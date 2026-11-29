import { BASS_FRET_COUNT, BASS_OPEN_STRING_MIDI, NOTE_NAMES } from './config'
import type { FretPosition } from './types'

/**
 * Every place on a 4-string bass in standard tuning where a note can be played.
 * @param midiNote MIDI note number.
 * @returns One position per string that reaches the note, low string first.
 */
export const fretPositions = (midiNote: number): FretPosition[] =>
  BASS_OPEN_STRING_MIDI.flatMap((openStringMidi, stringIndex) => {
    const fret = midiNote - openStringMidi
    return fret >= 0 && fret <= BASS_FRET_COUNT ? [{ stringIndex, fret }] : []
  })

/**
 * Short tablature label for a position: the string's letter, then the fret.
 * @param position Where the note is played.
 * @returns A label such as `E9` for the low E string at the ninth fret.
 */
export const formatFretPosition = ({ stringIndex, fret }: FretPosition): string =>
  `${NOTE_NAMES[BASS_OPEN_STRING_MIDI[stringIndex] % NOTE_NAMES.length]}${fret}`

/**
 * The position on the lowest string that reaches a note, where the hand stays when a player
 * works up one string. Pitch alone cannot tell which string was really used.
 * @param midiNote MIDI note number.
 * @returns The position on the lowest such string, or null when no string reaches the note.
 */
export const lowestStringPosition = (midiNote: number): FretPosition | null =>
  fretPositions(midiNote)[0] ?? null

/**
 * How a played note reads on a bass: its tablature positions, then optionally its MIDI number.
 * @param midiNote MIDI note number.
 * @param positions Where it was or could be played, low string first.
 * @param withMidi Whether to add the MIDI number. Default true.
 * @returns A label such as `E17 · MIDI 45`, `E17, A12, D7, G2`, or `MIDI 20` with no position.
 */
export const formatBassNote = (
  midiNote: number,
  positions: FretPosition[],
  withMidi = true
): string => {
  if (positions.length === 0) return `MIDI ${midiNote}`
  const tablature = positions.map(formatFretPosition).join(', ')
  return withMidi ? `${tablature} · MIDI ${midiNote}` : tablature
}
