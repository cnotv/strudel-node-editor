import { A4_HZ, A4_MIDI, BASS_OPEN_STRING_MIDI, SEMITONES_PER_OCTAVE } from './config'
import { midiToNoteName } from './noteEvents'
import type { StringTuning } from './types'

const CENTS_PER_OCTAVE = 1200

/**
 * The pitch of a MIDI note in equal temperament.
 * @param midiNote - The MIDI note number, where A4 is 69
 * @param a4Hz - The pitch of A4
 * @returns The frequency in hertz
 */
export const midiToFrequency = (midiNote: number, a4Hz = A4_HZ): number =>
  a4Hz * 2 ** ((midiNote - A4_MIDI) / SEMITONES_PER_OCTAVE)

/**
 * Which open string a pitch is closest to, and how far off it is.
 * @param frequency The pitch heard, in hertz.
 * @param a4Hz Tuning reference. Default 440.
 * @returns The nearest open string and its offset in cents, positive when sharp.
 */
export const tuneString = (frequency: number, a4Hz = A4_HZ): StringTuning =>
  BASS_OPEN_STRING_MIDI.map((openStringMidi, stringIndex) => ({
    stringIndex,
    stringName: midiToNoteName(openStringMidi),
    cents: CENTS_PER_OCTAVE * Math.log2(frequency / midiToFrequency(openStringMidi, a4Hz))
  })).reduce((nearest, candidate) =>
    Math.abs(candidate.cents) < Math.abs(nearest.cents) ? candidate : nearest
  )
