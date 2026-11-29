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
