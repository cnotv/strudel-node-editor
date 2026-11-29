import { BASS_FRET_COUNT, BASS_OPEN_STRING_MIDI, NOTE_NAMES } from './config'
import { midiToNoteName } from './noteEvents'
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
 * Picks one position per note. Pitch alone cannot tell which string was played, so this
 * guesses: an open string when one gives the note, else the string of the last note when it
 * reaches, as in a run along one string, else the position closest in frets to the last one.
 * @returns A function from MIDI note to its likely position, or null when no string reaches it.
 */
export const createPositionPicker = (): ((midiNote: number) => FretPosition | null) => {
  // ponytail: a guess from the last note; telling strings apart for sure needs timbre analysis
  let lastPosition: FretPosition | null = null
  return (midiNote) => {
    const positions = fretPositions(midiNote)
    const previous = lastPosition ?? { stringIndex: -1, fret: 0 }
    const picked =
      positions.find((position) => position.fret === 0) ??
      positions.find((position) => position.stringIndex === previous.stringIndex) ??
      positions.reduce<FretPosition | null>(
        (best, position) =>
          !best || Math.abs(position.fret - previous.fret) < Math.abs(best.fret - previous.fret)
            ? position
            : best,
        null
      )
    if (picked) lastPosition = picked
    return picked
  }
}

/**
 * How a played note reads on a bass: the note name for an open string, the tablature position
 * and the note name for a fretted one.
 * @param midiNote MIDI note number.
 * @param position Where it was played, if known.
 * @returns A label such as `E1` or `E9 - C#2`.
 */
export const formatBassNote = (midiNote: number, position: FretPosition | null): string =>
  position && position.fret > 0
    ? `${formatFretPosition(position)} - ${midiToNoteName(midiNote)}`
    : midiToNoteName(midiNote)
