import { describe, expect, it } from 'vitest'
import { fretPositions } from './fretboard'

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
