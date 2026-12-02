import { describe, expect, it } from 'vitest'
import {
  formatBassNote,
  formatFretPosition,
  fretPositions,
  lowestStringPosition
} from './fretboard'

describe('fretPositions', () => {
  it.each([
    ['the open low E', 28, [{ stringIndex: 0, fret: 0 }]],
    [
      'A1 on the E string and the open A',
      33,
      [
        { stringIndex: 0, fret: 5 },
        { stringIndex: 1, fret: 0 }
      ]
    ],
    ['G4 only at the top of the G string', 67, [{ stringIndex: 3, fret: 24 }]],
    ['nothing below the open low E', 27, []],
    ['nothing past the last fret', 68, []]
  ])('finds %s', (_description, midiNote, expected) => {
    expect(fretPositions(midiNote)).toEqual(expected)
  })
})

describe('formatFretPosition', () => {
  it.each([
    [{ stringIndex: 0, fret: 9 }, 'E9'],
    [{ stringIndex: 1, fret: 0 }, 'A0'],
    [{ stringIndex: 3, fret: 12 }, 'G12']
  ])('labels %o as %s', (position, expected) => {
    expect(formatFretPosition(position)).toBe(expected)
  })
})

describe('lowestStringPosition', () => {
  it.each([
    ['the open low E', 28, { stringIndex: 0, fret: 0 }],
    ['A2 on the E string', 45, { stringIndex: 0, fret: 17 }],
    ['the top of the E string', 52, { stringIndex: 0, fret: 24 }],
    ['F2 above the E string on the A string', 53, { stringIndex: 1, fret: 20 }],
    ['nothing below the low E', 20, null]
  ])('puts %s', (_description, midiNote, expected) => {
    expect(lowestStringPosition(midiNote)).toEqual(expected)
  })
})

describe('formatBassNote', () => {
  const a2Positions = [
    { stringIndex: 0, fret: 17 },
    { stringIndex: 1, fret: 12 },
    { stringIndex: 2, fret: 7 },
    { stringIndex: 3, fret: 2 }
  ]

  it.each([
    [28, [{ stringIndex: 0, fret: 0 }], true, 'E0 · MIDI 28'],
    [45, [{ stringIndex: 0, fret: 17 }], false, 'E17'],
    [45, a2Positions, false, 'E17, A12, D7, G2'],
    [45, a2Positions, true, 'E17, A12, D7, G2 · MIDI 45'],
    [20, [], false, 'MIDI 20']
  ])('labels MIDI %i at %o, with MIDI %s, as %s', (midiNote, positions, withMidi, expected) => {
    expect(formatBassNote(midiNote, positions, withMidi)).toBe(expected)
  })
})

describe('on a guitar', () => {
  it.each([
    ['the open low E', 40, [{ stringIndex: 0, fret: 0 }]],
    ['E6 only at the top of the high e string', 88, [{ stringIndex: 5, fret: 24 }]],
    ['nothing below the open low E', 39, []]
  ])('finds %s', (_description, midiNote, expected) => {
    expect(fretPositions(midiNote, 'guitar')).toEqual(expected)
  })

  it('tells the two E strings apart in a label', () => {
    expect(formatBassNote(64, fretPositions(64, 'guitar').slice(-2), false, 'guitar')).toBe(
      'B5, e0'
    )
  })
})
