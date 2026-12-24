import { describe, expect, it } from 'vitest'
import { arrange, note } from '@strudel/core'
import { readScheduledHaps } from './strudelOfflineRender'
import { STRUDEL_MAX_SONG_CYCLES } from './config'
import { findLoopBars, findPatternRepetition, findRepetitionCycles } from './patternRepetition'
import type { StrudelScheduledHap } from './types'

const hap = (beginCycle: number, durationCycles: number, note: string): StrudelScheduledHap => ({
  value: { note, s: 'square' },
  beginCycle,
  durationCycles
})

describe('findRepetitionCycles', () => {
  it.each([
    [
      'a coin played twice per cycle',
      [
        hap(0, 1 / 16, 'b5'),
        hap(1 / 16, 3 / 16, 'e6'),
        hap(0.5, 1 / 16, 'b5'),
        hap(9 / 16, 3 / 16, 'e6')
      ],
      0.5
    ],
    ['four identical kicks', [0, 0.25, 0.5, 0.75].map((begin) => hap(begin, 0.25, 'c2')), 0.25],
    [
      'a melody that never repeats inside the cycle',
      [hap(0, 0.25, 'c3'), hap(0.25, 0.25, 'e3'), hap(0.5, 0.25, 'g3'), hap(0.75, 0.25, 'c4')],
      1
    ],
    ['a pattern with no events', [], 1]
  ])('measures %s', (_, haps, expectedCycles) => {
    // Act
    const repetitionCycles = findRepetitionCycles(haps)

    // Assert
    expect(repetitionCycles).toBe(expectedCycles)
  })

  it('tells apart repeats that differ only in a control value', () => {
    // Arrange
    const haps = [
      hap(0, 0.5, 'c3'),
      { value: { note: 'c3', s: 'square', gain: 0.5 }, beginCycle: 0.5, durationCycles: 0.5 }
    ]

    // Act
    const repetitionCycles = findRepetitionCycles(haps)

    // Assert
    expect(repetitionCycles).toBe(1)
  })
})

const everyBar = (barCount: number, notes: string[]): StrudelScheduledHap[] =>
  Array.from({ length: barCount }, (_, bar) => hap(bar, 1, notes[bar % notes.length] ?? 'c3'))

// Random notes on one instrument are still one arrangement, so what never repeats is the sound.
const randomNotes = (barCount: number): StrudelScheduledHap[] =>
  Array.from({ length: barCount }, (_, bar) => ({
    value: { note: 'c3', s: `random${bar}` },
    beginCycle: bar,
    durationCycles: 1
  }))

describe('findLoopBars', () => {
  it.each([
    ['a one bar groove', everyBar(128, ['c3']), 1],
    ['a three bar melody', everyBar(128, ['c3', 'e3', 'g3']), 3],
    [
      'a three bar bass under a four bar lead, which meet again after twelve',
      [...everyBar(128, ['c2', 'f2', 'g2']), ...everyBar(128, ['c4', 'd4', 'e4', 'f4'])],
      12
    ],
    [
      'a twenty bar part, past the old sixteen bar limit',
      everyBar(
        128,
        Array.from({ length: 20 }, (_, bar) => `n${bar}`)
      ),
      20
    ],
    ['a pattern with no events', [], 1]
  ])('measures %s', (_, haps, expectedBars) => {
    // Act
    const loopBars = findLoopBars(haps, 64)

    // Assert
    expect(loopBars).toBe(expectedBars)
  })

  it('reports no loop when nothing repeats inside the limit', () => {
    // Arrange
    const haps = randomNotes(128)

    // Act
    const loopBars = findLoopBars(haps, 64)

    // Assert
    expect(loopBars).toBeNull()
  })
})

describe('findLoopBars with controls that drift', () => {
  const driftingBars = (barCount: number, notes: string[]): StrudelScheduledHap[] =>
    Array.from({ length: barCount }, (_, bar) => ({
      value: {
        note: notes[bar % notes.length],
        s: 'sawtooth',
        lpf: 300 + bar * 7.31,
        gain: 0.2 + bar / 1000
      },
      beginCycle: bar,
      durationCycles: 1
    }))

  const jitteringHats = (barCount: number): StrudelScheduledHap[] =>
    Array.from({ length: barCount }, (_, bar) => ({
      value: { s: 'hh', gain: 0.1 + (bar % 7) / 37 },
      beginCycle: bar + 0.25 + (bar % 5) / 40,
      durationCycles: 0.1 + (bar % 3) / 50
    }))

  it('measures the loop of a filter sweep that never lands on the same value', () => {
    // Arrange
    const haps = driftingBars(128, ['c3', 'e3', 'g3', 'a3'])

    // Act
    const loopBars = findLoopBars(haps, 64)

    // Assert
    expect(loopBars).toBe(4)
  })

  it('ignores a hat layer whose timing and gain vary every bar', () => {
    // Arrange
    const haps = [...everyBar(128, ['c2', 'g2', 'a2']), ...jitteringHats(128)]

    // Act
    const loopBars = findLoopBars(haps, 64)

    // Assert
    expect(loopBars).toBe(3)
  })

  it('still tells sections apart when their notes differ', () => {
    // Arrange
    const verse = Array.from({ length: 8 }, () => 'c3')
    const song = [...verse, ...Array.from({ length: 8 }, () => 'f3')]

    // Act
    const loopBars = findLoopBars(everyBar(128, song), 64)

    // Assert
    expect(loopBars).toBe(16)
  })
})

describe('findLoopBars with a layer that never repeats', () => {
  it('reports no loop for a random layer beside a two bar loop', () => {
    // Arrange
    const haps = [...everyBar(128, ['c2', 'g2']), ...randomNotes(128)]

    // Act
    const loopBars = findLoopBars(haps, 64)

    // Assert
    expect(loopBars).toBeNull()
  })
})

const readSongHaps = (pattern: unknown, maxCycles: number): StrudelScheduledHap[] =>
  readScheduledHaps(
    pattern,
    { format: 'wav', fileName: '', sampleRate: 48000, startCycle: 0, endCycle: maxCycles * 2 },
    0.5
  )

describe('findPatternRepetition', () => {
  it('measures every section of an arrange, not just its first bar', () => {
    // Arrange
    const verse = note('c3 e3 g3 e3')
    const chorus = note('<f3 a3> c4')
    const song = arrange([8, verse], [8, chorus], [4, verse])

    // Act
    const repetitionCycles = findPatternRepetition(readSongHaps(song, 64), 64)

    // Assert
    expect(repetitionCycles).toBe(20)
  })

  it('measures a three minute arrangement of 96 bars in full', () => {
    // Arrange
    const verse = note('c3 e3 g3 e3').s('sawtooth')
    const chorus = note('<f3 a3> c4').s('square')
    const song = arrange(
      [8, verse],
      [16, chorus],
      [16, verse],
      [16, chorus],
      [8, verse],
      [24, chorus],
      [8, verse]
    )

    // Act
    const repetitionCycles = findPatternRepetition(
      readSongHaps(song, STRUDEL_MAX_SONG_CYCLES),
      STRUDEL_MAX_SONG_CYCLES
    )

    // Assert
    expect(repetitionCycles).toBe(96)
  })

  it('measures a coin sped up with fast(2) as half a cycle', () => {
    // Arrange
    const coin = note('b5 e6@3 ~@4').fast(2)

    // Act
    const repetitionCycles = findPatternRepetition(readSongHaps(coin, 64), 64)

    // Assert
    expect(repetitionCycles).toBe(0.5)
  })

  it('reports no repetition when nothing repeats inside the limit', () => {
    // Arrange
    const haps = randomNotes(32)

    // Act
    const repetitionCycles = findPatternRepetition(haps, 16)

    // Assert
    expect(repetitionCycles).toBeNull()
  })
})
