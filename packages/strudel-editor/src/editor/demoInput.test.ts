// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildStringModel, createWasmDetector, guessStringPosition } from '@webgamekit/bass-midi'
import type { Instrument } from '@webgamekit/bass-midi'
import { STRUDEL_TAB_INSTRUMENTS } from './config'
import { synthesizeDemoTake } from './demoInput'

const SAMPLE_RATE = 48_000
const RENDER_QUANTUM = 128

const hear = (instrument: Instrument) => {
  const take = synthesizeDemoTake(instrument, SAMPLE_RATE)
  const detector = createWasmDetector(
    new WebAssembly.Module(
      readFileSync(new URL('../../../bass-midi/src/bass_midi.wasm', import.meta.url))
    ),
    SAMPLE_RATE,
    instrument
  )
  return Array.from({ length: Math.ceil(take.length / RENDER_QUANTUM) }, (_, quantum) =>
    detector.process(
      take.subarray(quantum * RENDER_QUANTUM, (quantum + 1) * RENDER_QUANTUM),
      quantum * RENDER_QUANTUM
    )
  ).flat()
}

describe('synthesizeDemoTake', () => {
  it.each<Instrument>(['bass', 'guitar'])(
    'is heard on a %s at the strings and frets it plays, with the default calibration',
    (instrument) => {
      const { defaultCalibration, demoPositions } = STRUDEL_TAB_INSTRUMENTS[instrument]
      const model = buildStringModel(defaultCalibration, instrument)!

      const heard = hear(instrument)
        .filter((event) => event.kind === 'off')
        .map((event) => guessStringPosition(event.midi, event.inharmonicity, model, instrument))

      expect(heard.map((guess) => guess?.position)).toEqual(demoPositions)
    }
  )
})
