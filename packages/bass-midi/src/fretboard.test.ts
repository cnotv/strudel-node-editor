import { describe, expect, it } from 'vitest'
import {
  createPositionPicker,
  formatBassNote,
  formatFretPosition,
  fretPositions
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

describe('createPositionPicker', () => {
  it('starts at the lowest fret', () => {
    expect(createPositionPicker()(37)).toEqual({ stringIndex: 1, fret: 4 })
  })

  it('prefers an open string', () => {
    const pickPosition = createPositionPicker()
    pickPosition(37)
    expect(pickPosition(38)).toEqual({ stringIndex: 2, fret: 0 })
  })

  it('stays on the string of the last note', () => {
    const pickPosition = createPositionPicker()
    pickPosition(28)
    expect(pickPosition(37)).toEqual({ stringIndex: 0, fret: 9 })
  })

  it('keeps the hand where it was playing', () => {
    const pickPosition = createPositionPicker()
    pickPosition(37)
    expect(pickPosition(37)).toEqual({ stringIndex: 1, fret: 4 })
    expect(createPositionPicker()(40)).toEqual({ stringIndex: 2, fret: 2 })
    const highUp = createPositionPicker()
    highUp(36)
    highUp(45)
    expect(highUp(37)).toEqual({ stringIndex: 1, fret: 4 })
  })

  it('moves along the neck to follow a high run', () => {
    const pickPosition = createPositionPicker()
    pickPosition(52)
    expect(pickPosition(49)).toEqual({ stringIndex: 3, fret: 6 })
  })

  it('returns null for a note no string reaches', () => {
    expect(createPositionPicker()(20)).toBeNull()
  })
})

describe('formatBassNote', () => {
  it.each([
    [28, { stringIndex: 0, fret: 0 }, 'E1'],
    [37, { stringIndex: 0, fret: 9 }, 'E9 - C#2'],
    [37, null, 'C#2']
  ])('shows MIDI %i at %o as %s', (midiNote, position, expected) => {
    expect(formatBassNote(midiNote, position)).toBe(expected)
  })
})
