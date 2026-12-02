import { INSTRUMENTS } from './config'
import { midiToNoteName } from './noteEvents'
import type { Instrument, StringTuning } from './types'

const CENTS_PER_OCTAVE = 1200
const A4_MIDI = 69
const SEMITONES_PER_OCTAVE = 12

const midiToFrequency = (midiNote: number, a4Hz: number): number =>
  a4Hz * 2 ** ((midiNote - A4_MIDI) / SEMITONES_PER_OCTAVE)

/**
 * Which open string a pitch is closest to, and how far off it is.
 * @param frequency The pitch heard, in hertz.
 * @param a4Hz Tuning reference. Default 440.
 * @param instrument Default `bass`.
 * @returns The nearest open string and its offset in cents, positive when sharp.
 */
export const tuneString = (
  frequency: number,
  a4Hz = 440,
  instrument: Instrument = 'bass'
): StringTuning =>
  INSTRUMENTS[instrument].openStringMidi
    .map((openStringMidi, stringIndex) => ({
      stringIndex,
      stringName: midiToNoteName(openStringMidi),
      cents: CENTS_PER_OCTAVE * Math.log2(frequency / midiToFrequency(openStringMidi, a4Hz))
    }))
    .reduce((nearest, candidate) =>
      Math.abs(candidate.cents) < Math.abs(nearest.cents) ? candidate : nearest
    )
