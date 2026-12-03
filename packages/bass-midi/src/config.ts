export const BASS_MIDI_PROCESSOR_NAME = 'bass-midi'

/** Matches `set_param` in crate/src/lib.rs. */
export const BASS_MIDI_PARAMETER_IDS = {
  gateDb: 0,
  releaseDb: 1,
  clarity: 2,
  stableHops: 3,
  a4Hz: 4,
  minNoteMs: 5,
  repluckJumpDb: 6,
  stringGuessMs: 7
} as const

export const FLOATS_PER_EVENT = 5

/** Matches INPUT_CAPACITY in crate/src/lib.rs. */
export const INPUT_CAPACITY = 4096

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** A 4-string bass (E1 A1 D2 G2) and a 6-string guitar (E2 A2 D3 G3 B3 E4), in standard tuning. */
export const INSTRUMENTS = {
  bass: { openStringMidi: [28, 33, 38, 43], stringNames: ['E', 'A', 'D', 'G'], detectorId: 0 },
  guitar: {
    openStringMidi: [40, 45, 50, 55, 59, 64],
    stringNames: ['E', 'A', 'D', 'G', 'B', 'e'],
    detectorId: 1
  }
}

export const FRET_COUNT = 24

/** Matches `set_param` in crate/src/lib.rs. */
export const INSTRUMENT_PARAMETER_ID = 8

/** Render quanta of 128 frames between pitch reports to the page: about 21 ms at 48 kHz. */
export const PITCH_REPORT_QUANTA = 8

/** Frets each string is plucked at to calibrate string guessing. */
export const STRING_CALIBRATION_FRETS = [0, 12]

/** ln(2) / 6: B of an ideal stiff string grows fourfold over 12 frets as its length halves. */
export const IDEAL_INHARMONICITY_GROWTH_PER_FRET = 0.11552453009332421

/** Below this a string guess falls back to the lowest string. */
export const MIN_STRING_GUESS_CONFIDENCE = 0.2

/** Time constant, in seconds, of a monitor volume change, so a slider move never clicks. */
export const BASS_MONITOR_RAMP_SECONDS = 0.02

/** The events a browser counts as a tap that may start audio. */
export const TAP_EVENTS = ['pointerup', 'touchend', 'click', 'keydown']
