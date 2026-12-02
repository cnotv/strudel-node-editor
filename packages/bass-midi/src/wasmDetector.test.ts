// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createWasmDetector } from './wasmDetector'
import type { DetectorEvent, Instrument } from './types'

const SAMPLE_RATE = 48_000
const RENDER_QUANTUM = 128

const midiToFrequency = (midiNote: number): number => 440 * 2 ** ((midiNote - 69) / 12)

const pluck = (midiNote: number, durationSeconds: number): Float32Array => {
  const frequency = midiToFrequency(midiNote)
  return Float32Array.from(
    { length: Math.round(durationSeconds * SAMPLE_RATE) },
    (_, frameIndex) => {
      const time = frameIndex / SAMPLE_RATE
      const envelope = Math.min(frameIndex / 96, 1) * Math.exp(-time * 2.5)
      const wave = Array.from({ length: 16 }, (_unused, harmonicIndex) => {
        const harmonic = harmonicIndex + 1
        return Math.sin(2 * Math.PI * frequency * harmonic * time) / harmonic
      }).reduce((sum, partial) => sum + partial, 0)
      return 0.3 * envelope * wave
    }
  )
}

const stiffStringPluck = (midiNote: number, inharmonicity: number, durationSeconds: number) => {
  const fundamental = midiToFrequency(midiNote)
  return Float32Array.from(
    { length: Math.round(durationSeconds * SAMPLE_RATE) },
    (_, frameIndex) => {
      const time = frameIndex / SAMPLE_RATE
      const wave = Array.from({ length: 16 }, (_unused, partialIndex) => {
        const partial = partialIndex + 1
        const frequency = partial * fundamental * Math.sqrt(1 + inharmonicity * partial ** 2)
        return (
          (Math.exp(-(1.5 + 0.8 * partial) * time) * Math.sin(2 * Math.PI * frequency * time)) /
          partial
        )
      }).reduce((sum, partialSample) => sum + partialSample, 0)
      return 0.3 * Math.min(frameIndex / 96, 1) * wave
    }
  )
}

const silence = (durationSeconds: number): Float32Array =>
  new Float32Array(Math.round(durationSeconds * SAMPLE_RATE))

const concatenate = (parts: Float32Array[]): Float32Array =>
  Float32Array.from(parts.flatMap((part) => [...part]))

const runDetector = (signal: Float32Array, instrument?: Instrument): DetectorEvent[] => {
  const wasmModule = new WebAssembly.Module(
    readFileSync(new URL('./bass_midi.wasm', import.meta.url))
  )
  const detector = createWasmDetector(wasmModule, SAMPLE_RATE, instrument)
  const quantumCount = Math.ceil(signal.length / RENDER_QUANTUM)
  const events = Array.from({ length: quantumCount }, (_, quantumIndex) => {
    const startFrame = quantumIndex * RENDER_QUANTUM
    return detector.process(signal.subarray(startFrame, startFrame + RENDER_QUANTUM), startFrame)
  }).flat()
  detector.destroy()
  return events
}

describe('createWasmDetector with the committed bass_midi.wasm', () => {
  it('hears notes above the bass range when told it is a guitar', () => {
    const signal = concatenate([silence(0.2), pluck(64, 0.5), pluck(81, 0.5), silence(0.3)])

    const noteOns = runDetector(signal, 'guitar').filter((event) => event.kind === 'on')

    expect(noteOns.map((event) => event.midi)).toEqual([64, 81])
  })

  it('detects a pluck sequence with a same-note re-pluck', () => {
    const signal = concatenate([
      silence(0.2),
      pluck(28, 0.5),
      pluck(33, 0.4),
      pluck(33, 0.4),
      silence(0.3)
    ])
    const events = runDetector(signal)

    const noteOns = events.filter((event) => event.kind === 'on')
    expect(noteOns.map((event) => event.midi)).toEqual([28, 33, 33])
    noteOns
      .map((event) => event.frame / SAMPLE_RATE)
      .forEach((onsetSeconds, noteIndex) => {
        expect(Math.abs(onsetSeconds - [0.2, 0.7, 1.1][noteIndex])).toBeLessThan(0.025)
      })
    expect(events.filter((event) => event.kind === 'off')).toHaveLength(3)
  })

  it('reports the inharmonicity of a sustained note on its note off', () => {
    const events = runDetector(concatenate([stiffStringPluck(45, 4e-4, 0.8), silence(0.3)]))
    expect(events.map((event) => event.kind)).toEqual(['on', 'inharmonicity', 'off'])
    expect(events[1].inharmonicity).toBe(events[2].inharmonicity)
    const measured = events.find((event) => event.kind === 'off')?.inharmonicity ?? 0
    expect(Math.abs(measured / 4e-4 - 1)).toBeLessThan(0.15)
  })

  it('stays quiet on silence', () => {
    expect(runDetector(silence(0.5))).toEqual([])
  })
})
