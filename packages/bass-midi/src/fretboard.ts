import { BASS_FRET_COUNT, BASS_OPEN_STRING_MIDI } from './config'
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
