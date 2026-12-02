import {
  BASS_MIDI_PARAMETER_IDS,
  FLOATS_PER_EVENT,
  INPUT_CAPACITY,
  INSTRUMENT_PARAMETER_ID,
  INSTRUMENTS
} from './config'
import type {
  BassMidiExports,
  DetectorEvent,
  DetectorEventKind,
  Instrument,
  WasmDetector
} from './types'

/** Indexed by the kind float of crate/src/lib.rs. */
const DETECTOR_EVENT_KINDS: DetectorEventKind[] = ['off', 'on', 'inharmonicity']

const REQUIRED_FUNCTIONS = [
  'bass_midi_create',
  'bass_midi_destroy',
  'bass_midi_input_ptr',
  'bass_midi_process',
  'bass_midi_events_ptr',
  'bass_midi_set_param',
  'bass_midi_frequency'
]

const readExports = (exports: WebAssembly.Exports): BassMidiExports => {
  const missing = [
    ...REQUIRED_FUNCTIONS.filter((name) => typeof exports[name] !== 'function'),
    ...(exports.memory instanceof WebAssembly.Memory ? [] : ['memory'])
  ]
  if (missing.length > 0)
    throw new Error(`bass_midi.wasm is missing exports: ${missing.join(', ')}`)
  return exports as unknown as BassMidiExports
}

/**
 * Instantiates the bass detector synchronously, as an AudioWorklet needs, and wraps its C ABI.
 * @param wasmModule The compiled `bass_midi.wasm`.
 * @param sampleRate Sample rate of the audio that will be fed in.
 * @param instrument Whose pitch range to listen for. Default `bass`.
 * @returns A detector that turns sample blocks into note events.
 */
export const createWasmDetector = (
  wasmModule: WebAssembly.Module,
  sampleRate: number,
  instrument: Instrument = 'bass'
): WasmDetector => {
  const exports = readExports(new WebAssembly.Instance(wasmModule, {}).exports)
  const detector = exports.bass_midi_create(sampleRate)
  // The crate allocates nothing after create, so memory never grows and these views stay valid.
  const input = new Float32Array(
    exports.memory.buffer,
    exports.bass_midi_input_ptr(detector),
    INPUT_CAPACITY
  )
  exports.bass_midi_set_param(detector, INSTRUMENT_PARAMETER_ID, INSTRUMENTS[instrument].detectorId)
  const eventsPointer = exports.bass_midi_events_ptr(detector)

  const process = (samples: Float32Array, startFrame: number): DetectorEvent[] => {
    input.set(samples.subarray(0, INPUT_CAPACITY))
    const eventCount = exports.bass_midi_process(detector, Math.min(samples.length, INPUT_CAPACITY))
    if (eventCount === 0) return []
    const floats = new Float32Array(
      exports.memory.buffer,
      eventsPointer,
      eventCount * FLOATS_PER_EVENT
    )
    return Array.from({ length: eventCount }, (_, eventIndex) => {
      const offset = eventIndex * FLOATS_PER_EVENT
      return {
        kind: DETECTOR_EVENT_KINDS[floats[offset]] ?? 'off',
        midi: floats[offset + 1],
        velocity: floats[offset + 2],
        frame: startFrame + floats[offset + 3],
        inharmonicity: floats[offset + 4]
      }
    })
  }

  return {
    process,
    setParameter: (name, value) =>
      exports.bass_midi_set_param(detector, BASS_MIDI_PARAMETER_IDS[name], value),
    readFrequency: () => exports.bass_midi_frequency(detector) || null,
    destroy: () => exports.bass_midi_destroy(detector)
  }
}
