import { buildStringModel, INSTRUMENTS, predictInharmonicity } from '@webgamekit/bass-midi'
import type { FretPosition, Instrument, StringModel } from '@webgamekit/bass-midi'
import {
  DEMO_AMPLITUDE,
  DEMO_ATTACK_SECONDS,
  DEMO_DECAY_PER_SECOND,
  DEMO_GAP_SECONDS,
  DEMO_NOTE_SECONDS,
  DEMO_PARTIAL_DECAY_PER_SECOND,
  DEMO_PARTIALS,
  STRUDEL_TAB_INSTRUMENTS
} from './config'
import type { StrudelDemoInput } from './types'

const A4_HZ = 440
const A4_MIDI = 69
const SEMITONES_PER_OCTAVE = 12

// A plucked stiff string: its partials sit sharp by the inharmonicity of the string and fret,
// which is what lets the string guess tell where the note was played.
const synthesizePluck = (
  instrument: Instrument,
  model: StringModel,
  position: FretPosition,
  sampleRate: number
): Float32Array => {
  const midiNote = INSTRUMENTS[instrument].openStringMidi[position.stringIndex] + position.fret
  const fundamental = A4_HZ * 2 ** ((midiNote - A4_MIDI) / SEMITONES_PER_OCTAVE)
  const inharmonicity = predictInharmonicity(model, position)
  const partials = Array.from({ length: DEMO_PARTIALS }, (_, partialIndex) => {
    const partial = partialIndex + 1
    return {
      partial,
      frequency: partial * fundamental * Math.sqrt(1 + inharmonicity * partial ** 2),
      decay: DEMO_DECAY_PER_SECOND + DEMO_PARTIAL_DECAY_PER_SECOND * partial
    }
  }).filter(({ frequency }) => frequency < sampleRate / 2)
  const noteFrames = Math.round(DEMO_NOTE_SECONDS * sampleRate)
  const gapFrames = Math.round(DEMO_GAP_SECONDS * sampleRate)
  return Float32Array.from({ length: noteFrames + gapFrames }, (_, frame) => {
    if (frame >= noteFrames) return 0
    const time = frame / sampleRate
    const wave = partials.reduce(
      (sum, { partial, frequency, decay }) =>
        sum + (Math.exp(-decay * time) * Math.sin(2 * Math.PI * frequency * time)) / partial,
      0
    )
    return DEMO_AMPLITUDE * Math.min(time / DEMO_ATTACK_SECONDS, 1) * wave
  })
}

/**
 * The demo take: one synthetic pluck at each demo position of an instrument, after a silence.
 * @param instrument - Whose notes to play
 * @param sampleRate - Sample rate of the audio to make
 * @returns Mono samples
 */
export const synthesizeDemoTake = (instrument: Instrument, sampleRate: number): Float32Array => {
  const { defaultCalibration, demoPositions } = STRUDEL_TAB_INSTRUMENTS[instrument]
  const model = buildStringModel(defaultCalibration, instrument)
  if (!model) throw new Error(`The default ${instrument} calibration misses an open string`)
  const leadingSilence = new Float32Array(Math.round(DEMO_GAP_SECONDS * sampleRate))
  const parts = [
    leadingSilence,
    ...demoPositions.map((position) => synthesizePluck(instrument, model, position, sampleRate))
  ]
  return Float32Array.from(parts.flatMap((part) => [...part]))
}

/**
 * Plays the demo take in a loop into a stream the detector can listen to, as if an instrument
 * were plugged in. Call it from a click, so the browser lets the audio start.
 * @param instrument - Whose notes to play
 * @returns The stream, and a function that stops the take
 */
export const createDemoInput = (instrument: Instrument): StrudelDemoInput => {
  const audioContext = new AudioContext()
  const take = synthesizeDemoTake(instrument, audioContext.sampleRate)
  const buffer = audioContext.createBuffer(1, take.length, audioContext.sampleRate)
  buffer.getChannelData(0).set(take)
  const source = new AudioBufferSourceNode(audioContext, { buffer, loop: true })
  const destination = audioContext.createMediaStreamDestination()
  source.connect(destination)
  source.start()
  void audioContext.resume()
  return { stream: destination.stream, close: () => void audioContext.close() }
}
