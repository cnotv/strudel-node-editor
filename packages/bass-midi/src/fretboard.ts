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
 * The position with the lowest fret, where a player reaching for a note usually plays it.
 * Pitch alone cannot tell which string was really used.
 * @param midiNote MIDI note number.
 * @returns The lowest-fret position, or null when no string reaches the note.
 */
export const lowestFretPosition = (midiNote: number): FretPosition | null =>
  fretPositions(midiNote).reduce<FretPosition | null>(
    (lowest, position) => (!lowest || position.fret < lowest.fret ? position : lowest),
    null
  )

/**
 * How a played note reads on a bass: its tablature position, then optionally its MIDI number.
 * @param midiNote MIDI note number.
 * @param position Where it was played, if known.
 * @param withMidi Whether to add the MIDI number. Default true.
 * @returns A label such as `E9 · MIDI 37` or `E9`, or `MIDI 20` when no string reaches the note.
 */
export const formatBassNote = (
  midiNote: number,
  position: FretPosition | null,
  withMidi = true
): string => {
  if (!position) return `MIDI ${midiNote}`
  const tablature = formatFretPosition(position)
  return withMidi ? `${tablature} · MIDI ${midiNote}` : tablature
}
