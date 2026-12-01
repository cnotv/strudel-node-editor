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

/** Open strings of a 4-string bass in standard tuning, low to high: E1, A1, D2, G2. */
export const BASS_OPEN_STRING_MIDI = [28, 33, 38, 43]

export const BASS_FRET_COUNT = 24

/** Render quanta of 128 frames between pitch reports to the page: about 21 ms at 48 kHz. */
export const PITCH_REPORT_QUANTA = 8

/** Frets each string is plucked at to calibrate string guessing. */
export const STRING_CALIBRATION_FRETS = [0, 12]

/** ln(2) / 6: B of an ideal stiff string grows fourfold over 12 frets as its length halves. */
export const IDEAL_INHARMONICITY_GROWTH_PER_FRET = 0.11552453009332421

/** Below this a string guess falls back to the lowest string. */
export const MIN_STRING_GUESS_CONFIDENCE = 0.2

export const A4_MIDI = 69
export const A4_HZ = 440
export const SEMITONES_PER_OCTAVE = 12

/** The synth voice: a sawtooth through a lowpass, a round electric bass. */
export const BASS_SYNTH_WAVEFORM = 'sawtooth' as const
export const BASS_SYNTH_FILTER_HZ = 900
export const BASS_SYNTH_FILTER_Q = 1
/** The voice's level at full velocity; a sawtooth through a resonant lowpass overshoots 1 without it. */
export const BASS_SYNTH_LEVEL = 0.5
/** Seconds the voice takes to reach its level; short, so the late detected onset is not later still. */
export const BASS_SYNTH_ATTACK_SECONDS = 0.005
/** Time constant, in seconds, of the fade after a note off. */
export const BASS_SYNTH_RELEASE_SECONDS = 0.04
/** Time constants after which a released voice is silent enough to stop. */
export const BASS_SYNTH_RELEASE_SPAN = 6
/** Time constant, in seconds, of an output volume change, so a slider move never clicks. */
export const BASS_OUTPUT_RAMP_SECONDS = 0.02
