import { describe, expect, it } from 'vitest'
import { formatBassNote, formatFretPosition, fretPositions, lowestFretPosition } from './fretboard'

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

describe('lowestFretPosition', () => {
  it.each([
    ['the open low E', 28, { stringIndex: 0, fret: 0 }],
    ['C#2 on the A string', 37, { stringIndex: 1, fret: 4 }],
    ['A2 on the G string', 45, { stringIndex: 3, fret: 2 }],
    ['G4 at the top of the G string', 67, { stringIndex: 3, fret: 24 }],
    ['nothing below the low E', 20, null]
  ])('puts %s', (_description, midiNote, expected) => {
    expect(lowestFretPosition(midiNote)).toEqual(expected)
  })
})

describe('formatBassNote', () => {
  it.each([
    [28, { stringIndex: 0, fret: 0 }, 'E0 · MIDI 28'],
    [37, { stringIndex: 0, fret: 9 }, 'E9 · MIDI 37'],
    [20, null, 'MIDI 20']
  ])('shows MIDI %i at %o as %s', (midiNote, position, expected) => {
    expect(formatBassNote(midiNote, position)).toBe(expected)
  })

  it.each([
    [37, { stringIndex: 0, fret: 9 }, 'E9'],
    [20, null, 'MIDI 20']
  ])('leaves out the MIDI number of %i at %o when asked: %s', (midiNote, position, expected) => {
    expect(formatBassNote(midiNote, position, false)).toBe(expected)
  })
})
