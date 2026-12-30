import type { Component, Ref } from 'vue'
import type { StrudelFlowTabInstrument } from '@webgamekit/strudel-flow'

/** The song the top bar names, and whether the code on screen has changed since it loaded. */
export type StrudelCurrentSong = {
  name: string
  isEdited: boolean
}

export type StrudelExample = {
  id: string
  label: string
  code: string
}

/** A sample manifest Strudel's `samples()` loads, with the folder its files are served from. */
export type StrudelSampleBank = {
  /** The sounds tab's heading for the bank's sounds. */
  label: string
  manifestUrl: string
  /** Where its files are served; also how a registered sound is traced back to its bank. */
  baseUrl: string
  /** strudel.cc's grouping, so the sounds tab can tell drum machines from other samples. */
  tag?: string
  /** Splits the bank into one group per machine, its sounds named `<machine>_<part>`. */
  groupsByMachine?: boolean
  /** Shared by every sound in the bank, so dropped from their readable names. */
  namePrefix?: string
}

/** A pattern the player saved under a name, kept in local storage. */
export type StrudelSavedPattern = {
  name: string
  code: string
}

export type StrudelEditorStatus = 'idle' | 'playing' | 'error'

/** Which editor the left side shows: the code editor or the node canvas. */
export type StrudelEditorMode = 'code' | 'flow'

export type StrudelEvaluationResult = {
  success: boolean
  errorMessage?: string
}

/** A render that hands back the file instead of downloading it. */
export type StrudelRenderResult = StrudelEvaluationResult & { file?: ArrayBuffer }

export type StrudelExportFormat = 'wav' | 'mp3' | 'midi' | 'strudel'

/** Where the save button puts the code: this browser, or a downloaded file. */
export type StrudelSaveTarget = 'local' | StrudelExportFormat

export type StrudelExportOptions = {
  /** WAV and MP3 are the sound as it plays; MIDI is its notes, for a DAW, a synth or a game; Strudel is the code itself. */
  format: StrudelExportFormat
  startCycle: number
  endCycle: number
  sampleRate: number
  fileName: string
}

export type StrudelExportStatus = 'idle' | 'rendering' | 'done' | 'error'

/** Where the scheduler is: the cycle it is playing and how fast cycles pass. */
export type StrudelPlaybackPosition = {
  cycle: number
  cyclesPerSecond: number
}

/** A song playing live through the engine, for a game that keeps time with it. */
export type StrudelLiveSong = {
  readPosition: () => StrudelPlaybackPosition
  stop: () => Promise<void>
  /** Holds the song at its current position; `resume` carries on from there. */
  pause: () => void
  resume: () => Promise<void>
}

/** What running code silently found: why it failed, or the sounds its first cycles play. */
export type StrudelCodeCheck = {
  /** Empty when the code evaluated and its opening cycles could be queried. */
  errorMessage: string
  /** The sounds the queried notes ask for, as superdough takes them. */
  soundValues: Record<string, unknown>[]
  /** Every sound registered once the code was evaluated, presets included. */
  knownSoundNames: string[]
}

export type StrudelPlayback = {
  evaluateCode: (patternCode: string) => Promise<StrudelEvaluationResult>
  stopPlayback: () => Promise<void>
  /** Holds the scheduler at its cycle, unlike `stopPlayback`, which rewinds to the start. */
  pausePlayback: () => void
  resumePlayback: () => Promise<void>
  readPosition: () => StrudelPlaybackPosition
  /** Plays on from this cycle, or starts there on the next Play when stopped. */
  seekToCycle: (cycle: number) => void
  /** Sets how loud the live output is, from 0 to 1; it starts at 1. */
  setVolume: (volume: number) => void
  /** Leaves these sounds unheard, named as the MIDI export names their tracks; none by default. */
  muteSounds: (soundNames: string[]) => void
  /** Bars the last played pattern takes to repeat as a whole, or null when it does not within `STRUDEL_MAX_SONG_CYCLES`. */
  measureLoop: () => number | null
  /** The last played pattern's notes over its first cycles, one lane per instrument. */
  measureLanes: (cycleCount: number) => StrudelTimelineLane[]
  /** Renders the cycles offline and downloads them as a WAV file. */
  renderToWav: (
    patternCode: string,
    exportOptions: StrudelExportOptions,
    signal?: AbortSignal
  ) => Promise<StrudelEvaluationResult>
  /** Renders the cycles offline and downloads them as an MP3 file. */
  renderToMp3: (
    patternCode: string,
    exportOptions: StrudelExportOptions,
    signal?: AbortSignal
  ) => Promise<StrudelEvaluationResult>
  /** Renders the cycles offline and returns the WAV file instead of downloading it. */
  renderToWavBytes: (
    patternCode: string,
    exportOptions: StrudelExportOptions
  ) => Promise<StrudelRenderResult>
  /** Renders the cycles to a MIDI file and returns it instead of downloading it. */
  renderToMidiBytes: (
    patternCode: string,
    exportOptions: StrudelExportOptions
  ) => Promise<StrudelRenderResult>
  /** Evaluates the code and queries its first cycles without playing it. */
  checkCode: (patternCode: string, cycleCount: number) => Promise<StrudelCodeCheck>
  /** The distinct recordings the code's notes need, read without playing it. */
  readSongSounds: (patternCode: string) => Promise<Record<string, unknown>[]>
  /**
   * How many cycles one play of the whole code lasts, every section included, read without
   * playing it; null when it does not repeat within `STRUDEL_MAX_SONG_CYCLES`.
   */
  measureRepetition: (patternCode: string) => Promise<number | null>
  /** Downloads the notes that start inside the cycles as a standard MIDI file. */
  renderToMidi: (
    patternCode: string,
    exportOptions: StrudelExportOptions,
    signal?: AbortSignal
  ) => Promise<StrudelEvaluationResult>
}

/** One instrument's row on the timeline: when each of its notes starts and how long it lasts, in cycles. */
export type StrudelTimelineLane = {
  /** The label shown, with a number when several layers play the same sound. */
  name: string
  /** The sound the layer plays, which the code spells out. */
  sound: string
  notes: { beginCycle: number; durationCycles: number; sourceRanges: StrudelSourceRange[] }[]
  /** The spans of code behind the lane's first note. */
  sourceRanges: StrudelSourceRange[]
  /** The instrument on the canvas that plays the lane, when there is one to mute or solo. */
  nodeId?: string
  isMuted?: boolean
  isSoloed?: boolean
}

/** A span of the code, from the first character to the one after the last. */
export type StrudelSourceRange = { from: number; to: number }

/** How the timeline follows the playhead: it stays put, keeps the playhead in view, or scrolls under a centred one. */
export type StrudelTimelineProgression = 'static' | 'follow' | 'centered'

/** One event of a pattern that starts inside the exported cycles, read off Strudel's hap. */
export type StrudelScheduledHap = {
  value: unknown
  beginCycle: number
  durationCycles: number
  /** Every span of code the event came from, empty when Strudel recorded no location. */
  sourceRanges: StrudelSourceRange[]
}

/** What the transpiler found in the evaluated code, in Strudel's own untyped shapes. */
export type StrudelEvaluationMeta = {
  miniLocations: unknown[]
  widgets: unknown[]
}

/** The CodeMirror editor: the code, plus inline sliders, widgets and the playhead. */
export type StrudelCodeMirror = {
  /** Replaces the code; false when it already matched, as after the player's own typing. */
  setCode: (patternCode: string) => boolean
  applyEvaluation: (meta: StrudelEvaluationMeta) => void
  highlight: (activeHaps: unknown[], time: number) => void
  clearHighlights: () => void
  /** Selects a span of the code, scrolls it into view and focuses the editor. */
  selectRange: (from: number, to: number) => void
  destroy: () => void
}

/** The code editor as playback sees it: where to show sliders, widgets, the playhead and visuals. */
export type StrudelEditorHandle = {
  applyEvaluation: (meta: StrudelEvaluationMeta) => void
  highlight: (activeHaps: unknown[], time: number) => void
  clearHighlights: () => void
  getDrawContext: () => CanvasRenderingContext2D | null
  clearVisuals: () => void
}

export type StrudelPlaybackHooks = {
  onEvaluated: (meta: StrudelEvaluationMeta) => void
  onFrame: (activeHaps: unknown[], time: number) => void
  onStopped: () => void
  getDrawContext: () => CanvasRenderingContext2D | null
}

export type StrudelPlaybackLoader = (hooks: StrudelPlaybackHooks) => Promise<StrudelPlayback>

export type StrudelCodeMirrorOptions = {
  parent: HTMLElement
  initialCode: string
  ariaLabel: string
  onCodeChange: (patternCode: string) => void
  onEvaluate: () => void
  onStop: () => void
  /** Ctrl or Cmd plus Z, and the redo keys; the editor keeps one history for the whole song. */
  onUndo: () => void
  onRedo: () => void
  /** Ctrl or Cmd plus click, with the document offset under the pointer. */
  onModifierClick: (position: number) => void
  /** The code's syntax problems, whenever they change. */
  onDiagnosticsChange: (diagnostics: StrudelCodeDiagnostic[]) => void
}

export type StrudelCodeDiagnostic = {
  from: number
  to: number
  /** The 1-based line the problem starts on. */
  line: number
  message: string
}

export type StrudelFunctionParameter = {
  name: string
  type: string
  description: string
}

/** One documented Strudel function, as its JSDoc comment in Strudel's own sources describes it. */
export type StrudelFunctionDocumentation = {
  name: string
  synonyms: string[]
  description: string
  params: StrudelFunctionParameter[]
  examples: string[]
}

/** The purpose headings the function list groups its functions under. */
export type StrudelApiGroupId =
  | 'sources'
  | 'time'
  | 'structure'
  | 'random'
  | 'signals'
  | 'tonal'
  | 'controls'
  | 'filters'
  | 'space'
  | 'drive'
  | 'synth'
  | 'visuals'
  | 'midi'

/** One heading in the function list. */
export type StrudelApiGroup = {
  id: StrudelApiGroupId
  label: string
  hint: string
  /** The learn page its functions are documented on. */
  docsUrl: string
}

/** A heading and the documented names it lists, as the catalog data declares them. */
export type StrudelApiGroupDefinition = StrudelApiGroup & {
  names: string[]
}

/** One documented Strudel function, placed under a heading, with the page that documents it. */
export type StrudelApiEntry = StrudelFunctionDocumentation & {
  group: StrudelApiGroupId
  docsUrl: string
}

/** A heading with the functions the current search leaves in it. */
export type StrudelApiGroupEntries = StrudelApiGroup & {
  entries: StrudelApiEntry[]
}

/** Everything the code editor completes from, beyond the language's own syntax. */
export type StrudelCompletionVocabulary = {
  functionDocumentations: StrudelFunctionDocumentation[]
  chordSymbols: string[]
  scaleNames: string[]
  /** The sounds the engine has registered, which is none until the first Play loads the kit. */
  listSoundNames: () => Promise<string[]>
}

export type StrudelMusicStyleId =
  | 'techno'
  | 'house'
  | 'drum-and-bass'
  | 'hip-hop'
  | 'ambient'
  | 'trance'
  | 'dub'
  | 'breakbeat'
  | 'synthwave'
  | 'stoner-rock'
  | 'grunge'
  | 'death-metal'
  | 'classical'
  | 'funk'
  | 'jazz'

/** What a layer of a pattern plays, as far as its sound names and calls tell. */
export type StrudelInstrumentRole =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'hihat'
  | 'percussion'
  | 'breaks'
  | 'bass'
  | 'chords'
  | 'melody'

/** A visual Strudel draws, by its method name without the inline underscore. */
export type StrudelVisualName =
  | 'pianoroll'
  | 'punchcard'
  | 'scope'
  | 'spectrum'
  | 'spiral'
  | 'pitchwheel'

/** An instrument a style expects, with the layer that adds it and why it belongs. */
export type StrudelStyleInstrument = {
  role: StrudelInstrumentRole
  label: string
  snippet: string
  reason: string
}

export type StrudelMusicStyle = {
  id: StrudelMusicStyleId
  label: string
  /** Words that name the style in a comment, lowercase. */
  keywords: string[]
  minBeatsPerMinute: number
  maxBeatsPerMinute: number
  /** The tempo a tempo hint sets. */
  beatsPerMinute: number
  instruments: StrudelStyleInstrument[]
  /** What code has to play before its style can be guessed from it. */
  definingRoles: StrudelInstrumentRole[]
  visuals: StrudelVisualName[]
}

export type StrudelStyleSource = 'picker' | 'comment' | 'code'

export type StrudelStyleDetection = {
  style: StrudelMusicStyle
  source: StrudelStyleSource
}

export type StrudelCodeRange = {
  from: number
  to: number
}

export type StrudelCodeTempo = {
  /** Null when the tempo is set with an expression too complex to read. */
  beatsPerMinute: number | null
  statement: StrudelCodeRange
}

/** What the hints need to know about a piece of code, read from its syntax tree. */
export type StrudelCodeFacts = {
  /** The first line's comment text without its slashes, or null when it is not a comment. */
  firstLineComment: string | null
  /** Where the comments at the top of the code end, or 0 when it starts with code. */
  headerEnd: number
  tempo: StrudelCodeTempo | null
  instrumentRoles: StrudelInstrumentRole[]
  visualNames: StrudelVisualName[]
  /** The top-level statements that make sound, `$:` blocks and plain expressions alike, muted blocks left out. */
  patternStatements: StrudelPatternStatement[]
  usesPatternBlocks: boolean
}

/** A top-level statement that makes sound, with what it alone plays and draws. */
export type StrudelPatternStatement = StrudelCodeRange & {
  /** The line the statement starts on, counting from 1. */
  line: number
  /** A `$:` block, which can be muted on its own, rather than the code's single pattern. */
  isBlock: boolean
  instrumentRoles: StrudelInstrumentRole[]
  visualNames: StrudelVisualName[]
  /** Each visual call chained on it, from its dot to its closing parenthesis. */
  visualCalls: StrudelCodeRange[]
  callNames: string[]
  /** Every word in its strings, lower case: sound names, notes and the like. */
  soundTokens: string[]
}

/** A variation a layer can take, chained onto the first layer playing one of its roles. */
export type StrudelPatternIdea = {
  id: string
  title: string
  reason: string
  snippet: string
  /** The call that shows a layer already has this variation. */
  callName: string
  targetRoles: StrudelInstrumentRole[]
  /** Sounds the variation does nothing to, so a layer playing one is passed over. */
  unsuitedSounds?: string[]
}

/** What every hint is built from: the code, what was read from it, and its style. */
export type StrudelHintContext = {
  code: string
  facts: StrudelCodeFacts
  style: StrudelMusicStyle
}

export type StrudelCodeEdit = {
  from: number
  to: number
  insert: string
}

/** Review what is there, fill what the style is missing, or keep going with an idea. */
export type StrudelHintKind = 'review' | 'tempo' | 'instrument' | 'visual' | 'idea'

/** What a hint's button does: add code, mute a layer with `_$:`, or remove code. */
export type StrudelHintAction = 'Add' | 'Mute' | 'Remove'

export type StrudelHint = {
  id: string
  kind: StrudelHintKind
  title: string
  reason: string
  /** The code the hint shows. */
  snippet: string
  actionLabel: StrudelHintAction
  /** What the button changes, worked out from the code the hint was built from. */
  edits: StrudelCodeEdit[]
}

/** What the address names: `?pattern=<id>&tab=<tab id>&mode=<mode>`, all optional. */
export type StrudelAddress = {
  patternId?: string
  /** As written in the address, so possibly not a tab at all. */
  tabName?: string
  /** As written in the address, so possibly not a mode at all. */
  modeName?: string
  /** As written in the address: any value but `0` or `false` opens the advanced Instrument tab. */
  advancedName?: string
  /** As written in the address, so possibly not an instrument at all. */
  instrumentName?: string
  /** As written in the address: any value but `0` or `false` plays the demo input. */
  demoName?: string
}

/** A note as a standard MIDI file stores it, timed in seconds from the start of the file. */
export type MidiFileNote = {
  trackName: string
  midi: number
  time: number
  duration: number
  /** 0 to 1. */
  velocity: number
}

export type StrudelTabId =
  | 'hints'
  | 'outline'
  | 'songs'
  | 'midi'
  | 'console'
  | 'settings'
  | 'synth'
  | 'compose'
  | 'sets'
  | 'flow'
  | 'instrument'

export type StrudelSoundEntry = {
  /** What code plays it by, as in `s("rolandtr909_bd")`. */
  name: string
  /** A readable name, such as "Bass drum" or "Acoustic bass". */
  label: string
  /** The heading it is listed under: its bank, drum machine or instrument family. */
  group: string
  type: string
  tag: string
  sampleCount: number
}

/** Sounds listed under one heading in the sounds tab. */
export type StrudelSoundGroup = {
  label: string
  sounds: StrudelSoundEntry[]
}

/** A drum machine as its alias list spells it. */
export type StrudelDrumMachine = {
  /** The machine's own spelling, such as "RolandTR909". */
  name: string
  /** The short bank name that also selects it, such as "TR909". */
  alias: string
}

/** What naming the sounds needs beyond the sound map, gathered while the library loads. */
export type StrudelSoundLibrary = {
  /** Keyed by the lower-case id the machine's sounds start with, such as "rolandtr909". */
  drumMachines: Record<string, StrudelDrumMachine>
}

export type StrudelSoundFilter = 'all' | 'samples' | 'drum-machines' | 'synths' | 'wavetables'

export type StrudelSoundsStatus = 'idle' | 'loading' | 'ready' | 'error'

/** Strudel ships untyped JS, so every function read off one of its modules starts as this. */
export type StrudelUnknownCallable = (...callArguments: unknown[]) => unknown

export type StrudelLogLevel = 'info' | 'warn' | 'error'

export type StrudelLogEntry = {
  id: number
  message: string
  level: StrudelLogLevel
}

export type DrumSound = 'bd' | 'sd' | 'hh'

export type TranscriptionStep = {
  drums: DrumSound[]
  bassNote: string | null
}

export type TranscriptionBar = {
  steps: TranscriptionStep[]
  chord: string | null
}

export type TranscriptionResult = {
  kind: 'grid'
  beatsPerMinute: number
  bars: TranscriptionBar[]
}

export type TempoEstimate = {
  beatsPerMinute: number
  phaseSeconds: number
}

export type TranscriptionStage = 'decoding' | 'onsets' | 'tempo' | 'notes' | 'done'

export type TranscriptionProgress = {
  stage: TranscriptionStage
  fraction: number
}

export type TranscriptionStatus = 'idle' | 'working' | 'done' | 'error'

export type TranscriptionRequest = {
  samples: Float32Array
  sampleRate: number
}

export type TranscriptionWorkerMessage =
  | { kind: 'progress'; progress: TranscriptionProgress }
  | { kind: 'result'; result: TranscriptionOutput }
  | { kind: 'error'; message: string }

export type TranscriptionRunner = (
  audioFile: File,
  onProgress: (progress: TranscriptionProgress) => void
) => Promise<TranscriptionOutput>

/** One file the Import tab read, kept in the order it arrived. */
export type ImportedTranscription = {
  id: number
  sourceName: string
  result: TranscriptionOutput
}

export type StrudelTranscriptionState = {
  transcriptionStatus: Ref<TranscriptionStatus>
  transcriptionProgress: Ref<TranscriptionProgress | null>
  importedTranscriptions: Ref<ImportedTranscription[]>
  transcribedCode: Readonly<Ref<string>>
  transcriptionWarnings: Readonly<Ref<string[]>>
  transcriptionError: Ref<string>
  addVisualizer: Ref<boolean>
  transcribeFiles: (chosenFiles: File[]) => Promise<void>
  removeTranscription: (transcriptionId: number) => void
  loadTranscription: () => void
  addTranscription: () => void
}

export type MidiDeviceStatus = 'idle' | 'connecting' | 'ready' | 'unsupported' | 'denied'

export type MidiDevicesState = {
  midiDeviceStatus: Ref<MidiDeviceStatus>
  midiInputNames: Ref<string[]>
  midiOutputNames: Ref<string[]>
  connectMidiDevices: () => Promise<void>
}

export type MidiSnippet = {
  id: string
  title: string
  description: string
  code: string
}

/** What an import produces: a grid of drums, bass and chords, the notes of a tab or a score. */
export type TranscriptionOutput = TranscriptionResult | TabTranscription | ScoreTranscription

export type TabInstrument = StrudelFlowTabInstrument

/** MIDI note of each open string, from the top staff line down, for every instrument. */
export type TabOpenStrings = Record<TabInstrument, number[]>

/** One struck chord or note of a tab bar; an empty note list is a rest. */
export type TabEvent = {
  notes: string[]
  beats: number
}

export type TabTranscription = {
  kind: 'tab'
  beatsPerMinute: number
  instrument: TabInstrument
  bars: TabEvent[][]
  warnings: string[]
}

/** A tab or a piano score read from one file, before it joins a song. */
export type SongSource = {
  sourceName: string
  transcription: TabTranscription | ScoreTranscription
}

/** One block of a song: a tab, or one hand of a score, named for what it plays. */
export type SongInstrument = {
  label: string
  sourceName: string
  sourceIndex: number
  sound: string
  bars: TabEvent[][]
}

/** Several imported files played together on the first file's tempo and metre. */
export type ImportedSong = {
  beatsPerMinute: number
  beatsPerBar: number
  sources: SongSource[]
  instruments: SongInstrument[]
  warnings: string[]
}

/** How the tab and score imports write their code. */
export type ImportCodeOptions = {
  addVisualizer: boolean
}

/** How far each pixel sits from the page background, so dark and light themes read alike. */
export type TabImage = {
  width: number
  height: number
  deviation: Uint8Array
}

export type TabImageRequest = {
  width: number
  height: number
  pixels: Uint8ClampedArray
  /** The tunings to name notes by; the worker cannot import the package that holds them. */
  openStrings: TabOpenStrings
}

export type TabSystem = {
  lineYs: number[]
  startX: number
  endX: number
}

export type TabBarSpan = {
  startX: number
  endX: number
}

export type TabGlyph = {
  centerX: number
  lineIndex: number
  fret: number | null
}

export type TabStem = {
  x: number
  beams: number
  isTriplet: boolean
}

export type Clef = 'treble' | 'bass'

/** A treble and a bass staff joined by bar lines, as in piano music. */
export type GrandStaff = {
  treble: TabSystem
  bass: TabSystem
}

/** What sits at the start of a staff: the clef, the key signature and, on the first, the metre. */
export type StaffPrelude = {
  clef: Clef
  /** Positive for sharps, negative for flats. */
  keyAccidentals: number
  beatsPerBar: number | null
  endX: number
}

export type PixelBox = {
  left: number
  right: number
  top: number
  bottom: number
}

export type NoteHead = PixelBox & {
  centerX: number
  centerY: number
  isHollow: boolean
}

/** A struck chord, a held note or a rest of one staff, before it is named and timed. */
export type ScoreEvent = {
  x: number
  heads: NoteHead[]
  beats: number
}

export type ScoreBar = {
  rightHand: TabEvent[]
  leftHand: TabEvent[]
}

export type ScoreTranscription = {
  kind: 'score'
  beatsPerMinute: number
  beatsPerBar: number
  bars: ScoreBar[]
  warnings: string[]
}

/** A point on screen, in client pixels. */
export interface ScreenPoint {
  clientX: number
  clientY: number
}

/** A pointer's position on the timeline track, with what it takes to turn it into a cycle. */
export interface TrackPointerReading {
  clientX: number
  trackLeft: number
  trackWidth: number
  timelineBars: number
  seekStep: number
}

/** A touch on the timeline in progress: a tap until it lifts, or a drag of the playhead. */
export interface TimelineTouchGesture extends ScreenPoint {
  pointerId: number
  kind: 'tap' | 'drag'
}

/**
 * The controls of the Instrument tab a host can draw itself, each a component with the editor's own
 * props and events, so a host's wrapper maps them to its UI kit:
 * - `Button`: `variant` (`default` or `outline`), `size` (`sm`), `disabled`, `title`, `aria-pressed`, a default slot, `click`.
 * - `IconButton`: `title`, `aria-label`, `active`, `size`, `variant`, a default slot with an icon, `click`.
 * - `Select`: `modelValue` (a string), `options` (`{ value, label }`), `disabled`, `aria-label`, `update:modelValue`.
 * - `Slider`: `modelValue` (a one number list), `min`, `max`, `step`, `label`, `update:modelValue` with a list.
 * - `Checkbox`: `modelValue` (a boolean), `id`, `update:modelValue`.
 */
export type StrudelBassTabUi = {
  Button?: Component
  IconButton?: Component
  Select?: Component
  Slider?: Component
  Checkbox?: Component
  /** The synth instrument: receives `label`, `modelValue` (a sound name) and `groups` (`{ label, samples: { value, label }[] }[]`), emits `update:modelValue`. */
  SoundPicker?: Component
}

/** What the Instrument tab plays back, as a game needs it to play the bass during a round. */
export type StrudelBassPlayback = {
  /** The gain of the raw bass passed through, for `createBassMidi`'s `monitorVolume`; 0 mutes it. */
  monitorVolume: number
  /** The synth's level, from 0 (off) upward, for `createBassSynthPlayer`. */
  synthVolume: number
}

export type StrudelBassSynthPlayerOptions = {
  readSound: () => string
  /** From 0, which plays nothing, upward; read at each note. */
  readVolume: () => number
  onError: (error: unknown) => void
}

export type StrudelBassSynthPlayer = {
  /** Unlocks the page's audio; call it straight from a click. */
  prepare: () => void
  noteOn: (midiNote: number, velocity: number) => void
  noteOff: () => void
}

/** Synthetic notes standing in for a plugged in instrument. */
export type StrudelDemoInput = {
  stream: MediaStream
  close: () => void
}

export type StrudelToast = {
  id: number
  message: string
  /** The label of the one button on the toast, such as Undo; absent when the toast only informs. */
  actionLabel?: string
  onAction?: () => void
}

export type StrudelToastRequest = Omit<StrudelToast, 'id'> & {
  /** How long it stays before it fades; defaults to the config value. */
  durationMilliseconds?: number
}

export type StrudelShortcutAction =
  | { type: 'playPause' | 'stop' | 'toggleLoop' | 'save' | 'toggleShortcuts' }
  | { type: 'openPanel'; panelNumber: number }

export type StrudelShortcutKeyEvent = Pick<
  KeyboardEvent,
  'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'
>

export type StrudelShortcutFocus = {
  /** Focus is in a text field, where letters are typed rather than commands. */
  isTyping: boolean
  /** Focus is on the node canvas, which keeps Space and the letter keys for itself. */
  isOnCanvas: boolean
  /** Focus is on a button or link, which Space and Enter already press. */
  isOnControl: boolean
}

export type StrudelShortcutRow = {
  group: 'Playback' | 'Song' | 'Panels' | 'Help'
  keys: string
  description: string
}

export type StrudelRailBadge = {
  /** What the badge shows, a count or "9+". */
  text: string
  /** What a screen reader hears after the tab's name. */
  description: string
}

export type StrudelRailBadges = Partial<Record<StrudelTabId, StrudelRailBadge>>

/** A stretch of the song that loops on its own, in whole bars; the end is exclusive. */
export type StrudelLoopRegion = {
  start: number
  end: number
}

export type StrudelTempoBandId = 'slow' | 'medium' | 'fast'

export type StrudelSongFilters = {
  query: string
  /** A style as the song's name writes it in brackets, or empty for any. */
  style: string
  tempoBand: StrudelTempoBandId | null
  favouritesOnly: boolean
}

export type StrudelThemeChoice = 'system' | 'light' | 'dark'

export type StrudelSettingsSectionId = 'ai' | 'database' | 'appearance' | 'editor' | 'audio'

export type StrudelSettingsSection = {
  id: StrudelSettingsSectionId
  title: string
  keywords: string
}

/** A named point on the timeline, at the start of a bar counted from 0. */
export type StrudelSectionMarker = {
  bar: number
  name: string
}

/** One pattern of the code: a `$:` or `name:` line and the lines that continue it. */
export type StrudelCodeBlock = {
  /** The word the block is named by, or the start of its code for a plain `$:`. */
  label: string
  /** Counted from 1. */
  startLine: number
  endLine: number
  /** Character offsets of the whole block, first line to the end of its last line. */
  from: number
  to: number
  /** True when the line starts with `_`, which Strudel plays as silence. */
  isMuted: boolean
}

/** One line of a side-by-side comparison; a side is empty where the other side has the only line. */
export type StrudelDiffRow = {
  kind: 'same' | 'removed' | 'added' | 'changed'
  /** Counted from 1, or null where this side has no line. */
  beforeNumber: number | null
  beforeText: string
  afterNumber: number | null
  afterText: string
}

/** A rewrite of the song that waits for the player to accept it. */
export type StrudelPendingChange = {
  /** What made the edit, such as the name of a hint or "Compose". */
  title: string
  beforeCode: string
  afterCode: string
}

/** The heights a phone's bottom sheet rests at. */
export type StrudelSheetSnap = 'half' | 'full'

/** A finger on the sheet's grabber: where it landed and how tall the sheet was then. */
export type StrudelSheetDrag = {
  pointerId: number
  startY: number
  startShare: number
  hasMoved: boolean
}
