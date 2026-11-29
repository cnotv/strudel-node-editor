export const BASS_MIDI_PROCESSOR_NAME = 'bass-midi'

/** Matches `set_param` in crate/src/lib.rs. */
export const BASS_MIDI_PARAMETER_IDS = {
  gateDb: 0,
  releaseDb: 1,
  clarity: 2,
  stableHops: 3,
  a4Hz: 4,
  minNoteMs: 5,
  repluckJumpDb: 6
} as const

export const FLOATS_PER_EVENT = 4

/** Matches INPUT_CAPACITY in crate/src/lib.rs. */
export const INPUT_CAPACITY = 4096

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** Open strings of a 4-string bass in standard tuning, low to high: E1, A1, D2, G2. */
export const BASS_OPEN_STRING_MIDI = [28, 33, 38, 43]

export const BASS_FRET_COUNT = 24

/** Render quanta of 128 frames between pitch reports to the page: about 21 ms at 48 kHz. */
export const PITCH_REPORT_QUANTA = 8
