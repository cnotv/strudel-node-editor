import { FRET_COUNT, INSTRUMENTS } from './config'
import type { FretPosition, Instrument } from './types'

/**
 * Whether a value from outside, such as a query parameter or storage, names an instrument.
 * @param value Anything.
 * @returns True for `bass` or `guitar`.
 */
export const isInstrument = (value: unknown): value is Instrument =>
  value === 'bass' || value === 'guitar'

/**
 * Every place on an instrument in standard tuning where a note can be played.
 * @param midiNote MIDI note number.
 * @param instrument Default `bass`.
 * @returns One position per string that reaches the note, low string first.
 */
export const fretPositions = (midiNote: number, instrument: Instrument = 'bass'): FretPosition[] =>
  INSTRUMENTS[instrument].openStringMidi.flatMap((openStringMidi, stringIndex) => {
    const fret = midiNote - openStringMidi
    return fret >= 0 && fret <= FRET_COUNT ? [{ stringIndex, fret }] : []
  })

/**
 * Short tablature label for a position: the string's letter, then the fret.
 * @param position Where the note is played.
 * @param instrument Default `bass`.
 * @returns A label such as `E9` for the low E string at the ninth fret; a guitar's high E is `e`.
 */
export const formatFretPosition = (
  { stringIndex, fret }: FretPosition,
  instrument: Instrument = 'bass'
): string => `${INSTRUMENTS[instrument].stringNames[stringIndex]}${fret}`

/**
 * The position on the lowest string that reaches a note, where the hand stays when a player
 * works up one string. Pitch alone cannot tell which string was really used.
 * @param midiNote MIDI note number.
 * @param instrument Default `bass`.
 * @returns The position on the lowest such string, or null when no string reaches the note.
 */
export const lowestStringPosition = (
  midiNote: number,
  instrument: Instrument = 'bass'
): FretPosition | null => fretPositions(midiNote, instrument)[0] ?? null

/**
 * How a played note reads: its tablature positions, then optionally its MIDI number.
 * @param midiNote MIDI note number.
 * @param positions Where it was or could be played, low string first.
 * @param withMidi Whether to add the MIDI number. Default true.
 * @param instrument Default `bass`.
 * @returns A label such as `E17 · MIDI 45`, `E17, A12, D7, G2`, or `MIDI 20` with no position.
 */
export const formatBassNote = (
  midiNote: number,
  positions: FretPosition[],
  withMidi = true,
  instrument: Instrument = 'bass'
): string => {
  if (positions.length === 0) return `MIDI ${midiNote}`
  const tablature = positions.map((position) => formatFretPosition(position, instrument)).join(', ')
  return withMidi ? `${tablature} · MIDI ${midiNote}` : tablature
}
