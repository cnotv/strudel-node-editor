export type Instrument = 'bass' | 'guitar'

export interface InstrumentTuning {
  /** Open strings in standard tuning as MIDI notes, low to high. */
  openStringMidi: number[]
  /** The letter each string goes by in tablature, low to high. */
  stringNames: string[]
  /** The instrument's number in `set_param` of crate/src/lib.rs. */
  detectorId: number
}

/** Calibration knobs for the detector. Every one has a default in the Rust crate. */
export interface BassMidiParameters {
  /** Level a silent string must rise above before a note can start, in dBFS. Default -45. */
  gateDb: number
  /** Level a sounding note must fall below to end, in dBFS. Default -55. */
  releaseDb: number
  /** Lowest pitch clarity (0 to 1) a reading needs to count. Default 0.8. */
  clarity: number
  /** Consecutive 5 ms hops a semitone must hold before it becomes a note. Default 3. */
  stableHops: number
  /** Tuning reference. Default 440. */
  a4Hz: number
  /** Shortest note a re-pluck may cut off, in milliseconds. Default 60. */
  minNoteMs: number
  /** Level rise that counts as a new pluck of a held note, in dB. Default 6. */
  repluckJumpDb: number
  /**
   * How long a note is measured, from its pluck, before its inharmonicity is reported for the
   * string guess, in milliseconds: longer is more precise but later. 40 to 400, default 85.
   */
  stringGuessMs: number
}

export type BassMidiParameterName = keyof BassMidiParameters

export type DetectorEventKind = 'on' | 'off' | 'inharmonicity'

/** An event as the Wasm detector reports it, timed in input frames. */
export interface DetectorEvent {
  /** `inharmonicity` comes once about 85 ms after the pluck, before its note off; 0 when unclear. */
  kind: DetectorEventKind
  midi: number
  velocity: number
  frame: number
  /** On a note off, the string's inharmonicity B measured while it sounded; 0 when unmeasured. */
  inharmonicity: number
}

/** A detector event timed in seconds on the AudioContext clock. */
export interface TimedDetectorEvent {
  kind: DetectorEventKind
  midi: number
  velocity: number
  time: number
  inharmonicity: number
}

export interface BassNoteOnEvent {
  midi: number
  /** Onset on the AudioContext clock, in seconds. */
  time: number
  /** 0 to 1. */
  velocity: number
}

/** A finished note, shaped like the editor's MIDI export note. */
export interface BassNoteEvent extends BassNoteOnEvent {
  duration: number
  /** The string's inharmonicity B, for `guessStringPosition`; 0 when the note was too short. */
  inharmonicity?: number
}

/** The sounding note's inharmonicity, measured while it still rings. */
export interface BassInharmonicityEvent {
  midi: number
  /** When it was measured, on the AudioContext clock, in seconds. */
  time: number
  inharmonicity: number
}

export interface PairedNote {
  noteOn?: BassNoteOnEvent
  noteOff?: BassNoteEvent
}

export interface WasmDetector {
  /** Feeds samples starting at input frame `startFrame` and returns the events they completed. */
  process: (samples: Float32Array, startFrame: number) => DetectorEvent[]
  setParameter: (name: BassMidiParameterName, value: number) => void
  /** The latest clear pitch reading in hertz, or null while silent or unclear. */
  readFrequency: () => number | null
  destroy: () => void
}

export interface BassMidiExports {
  memory: WebAssembly.Memory
  bass_midi_create: (sampleRate: number) => number
  bass_midi_destroy: (detector: number) => void
  bass_midi_input_ptr: (detector: number) => number
  bass_midi_process: (detector: number, frameCount: number) => number
  bass_midi_events_ptr: (detector: number) => number
  bass_midi_set_param: (detector: number, parameterId: number, value: number) => void
  bass_midi_frequency: (detector: number) => number
}

export interface BassMidiOptions {
  /** What is plugged in; it sets the pitch range listened for. Default `bass`. */
  instrument?: Instrument
  /** Audio to listen to instead of an input device, such as a test signal; `deviceId` is then ignored. */
  stream?: MediaStream
  /** An `audioinput` device id from `listAudioInputs`; the default input when left out. */
  deviceId?: string
  /** Which input of the interface the bass is plugged into, from 0. Default 0. */
  inputChannel?: number
  params?: Partial<BassMidiParameters>
  onNoteOn?: (event: BassNoteOnEvent) => void
  onNoteOff?: (event: BassNoteEvent) => void
  /** Receives the sounding note's inharmonicity about 85 ms after the pluck (0 when unclear), for `guessStringPosition`. */
  onInharmonicity?: (event: BassInharmonicityEvent) => void
  /** Receives one line per finished note. */
  onLog?: (line: string) => void
  /** Receives the pitch in hertz about 50 times a second, or null while silent; for a tuner. */
  onPitch?: (frequency: number | null) => void
  /** Volume, from 0 to 1, of the raw bass passed through to the default output. Default 0. */
  monitorVolume?: number
}

export interface BassMidiHandle {
  audioContext: AudioContext
  /** How many input channels the chosen device delivers. */
  inputChannelCount: number
  setParams: (params: Partial<BassMidiParameters>) => void
  /** Changes the monitor volume, from 0 to 1, while listening. */
  setMonitorVolume: (volume: number) => void
  stop: () => Promise<void>
}

export interface BassMidiProcessorOptions {
  wasmModule: WebAssembly.Module
  instrument: Instrument
  params: Partial<BassMidiParameters>
}

export type WorkletToMainMessage = { events: TimedDetectorEvent[]; frequency: number | null }
export type MainToWorkletMessage = { params: Partial<BassMidiParameters> }

/** The globals an AudioWorkletGlobalScope adds, which the DOM library does not type. */
export interface AudioWorkletScope {
  sampleRate: number
  currentFrame: number
  AudioWorkletProcessor: {
    prototype: object
    new (options: unknown): AudioWorkletProcessorInstance
  }
  registerProcessor: (name: string, processorConstructor: unknown) => void
}

/** The part of AudioWorkletNodeOptions the bass processor reads. */
export interface BassMidiProcessorConstructorOptions {
  processorOptions: BassMidiProcessorOptions
}

export type ProcessCallback = (inputs: Float32Array[][]) => boolean

export interface AudioWorkletProcessorInstance {
  readonly port: MessagePort
}

/** Where a note can be played: string 0 is the lowest. */
export interface FretPosition {
  stringIndex: number
  fret: number
}

/** How far an open string is from being in tune. */
export interface StringTuning {
  /** 0 for the lowest string. */
  stringIndex: number
  /** Such as `E1`. */
  stringName: string
  /** Positive when sharp, negative when flat. */
  cents: number
}

/** One calibration pluck and the inharmonicity its note off reported. */
export interface StringMeasurement extends FretPosition {
  inharmonicity: number
}

/** A string's inharmonicity along the neck: B at the open string times e^(growth * fret). */
export interface StringInharmonicity {
  openInharmonicity: number
  growthPerFret: number
}

/** One curve per string, lowest first. */
export type StringModel = StringInharmonicity[]

export interface StringGuess {
  position: FretPosition
  /** 0 to 1; 0 when the guess fell back to the lowest string. */
  confidence: number
}
