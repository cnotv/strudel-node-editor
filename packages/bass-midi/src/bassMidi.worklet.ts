import { BASS_MIDI_PROCESSOR_NAME, PITCH_REPORT_QUANTA } from './config'
import { createWasmDetector } from './wasmDetector'
import type {
  AudioWorkletProcessorInstance,
  AudioWorkletScope,
  BassMidiParameterName,
  BassMidiParameters,
  BassMidiProcessorConstructorOptions,
  MainToWorkletMessage,
  ProcessCallback,
  WorkletToMainMessage
} from './types'

const workletScope = globalThis as unknown as AudioWorkletScope

const applyParameters = (
  setParameter: (name: BassMidiParameterName, value: number) => void,
  params: Partial<BassMidiParameters>
) =>
  Object.entries(params).forEach(([name, value]) =>
    setParameter(name as BassMidiParameterName, value)
  )

const startProcessing = (
  processor: AudioWorkletProcessorInstance,
  { processorOptions: { wasmModule, instrument, params } }: BassMidiProcessorConstructorOptions
): ProcessCallback => {
  const detector = createWasmDetector(wasmModule, workletScope.sampleRate, instrument)
  applyParameters(detector.setParameter, params)
  processor.port.addEventListener('message', ({ data }: MessageEvent<MainToWorkletMessage>) =>
    applyParameters(detector.setParameter, data.params)
  )
  processor.port.start()

  let quantaSinceReport = 0
  return (inputs) => {
    const samples = inputs[0]?.[0]
    if (!samples) return true
    const events = detector.process(samples, workletScope.currentFrame)
    quantaSinceReport += 1
    if (events.length > 0 || quantaSinceReport >= PITCH_REPORT_QUANTA) {
      quantaSinceReport = 0
      const message: WorkletToMainMessage = {
        events: events.map(({ frame, ...event }) => ({
          ...event,
          time: frame / workletScope.sampleRate
        })),
        frequency: detector.readFrequency()
      }
      processor.port.postMessage(message)
    }
    return true
  }
}

// registerProcessor demands a constructor whose prototype has `process`, and this repo has no
// classes. A Proxy over an empty function supplies both: the prototype comes from the `get`
// trap and each instance is built by subclassing AudioWorkletProcessor in the `construct` trap.
const processCallbacks = new WeakMap<object, ProcessCallback>()
const processorPrototype: object = Object.create(workletScope.AudioWorkletProcessor.prototype, {
  process: {
    value(this: object, inputs: Float32Array[][]): boolean {
      return processCallbacks.get(this)?.(inputs) ?? false
    }
  }
})

function constructibleTarget() {}

const BassMidiProcessor = new Proxy(constructibleTarget, {
  get: (target, key) => (key === 'prototype' ? processorPrototype : Reflect.get(target, key)),
  construct: (_target, [options]: [BassMidiProcessorConstructorOptions], newTarget) => {
    const processor: AudioWorkletProcessorInstance = Reflect.construct(
      workletScope.AudioWorkletProcessor,
      [options],
      newTarget
    )
    processCallbacks.set(processor, startProcessing(processor, options))
    return processor
  }
})

workletScope.registerProcessor(BASS_MIDI_PROCESSOR_NAME, BassMidiProcessor)
