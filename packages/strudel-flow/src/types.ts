import type { ComputedRef, Ref } from 'vue'
import type { MachineValues } from './machines/types'
import type { StrudelFlowRack } from './sets/types'

export type StrudelFlowNodeKind =
  | 'pad'
  | 'beats'
  | 'chords'
  | 'notes'
  | 'samples'
  | 'code'
  | 'arrange'
  | 'voice'
  | 'machine'
  | 'mask'
  | 'struct'
  | 'slow'
  | 'voicing'
  | 'visualizer'
  | 'effect'
  | 'function'

export type StrudelFlowNodeCategory = 'Instruments' | 'Effects' | 'Sounds'

/** Set on an instrument whose pattern is silenced with `.hush()` or a `_$:` block. */
export type StrudelFlowMuteFlag = {
  muted?: boolean
}

/** One Beats track: a sample name, its sixteen step switches, and per-step variations. */
export type StrudelFlowDrumRow = {
  sound: string
  steps: boolean[]
  modifiers: Record<number, string>
  /** The mini-notation as the song wrote it; when set it plays instead of `steps`. */
  pattern?: string
  /** What `.gain(...)` is given, as written: a number, a quoted pattern or a signal. */
  level?: string
  /** Calls after the gain, kept as written, such as `.room(.25)`. */
  extras?: string
}

export type StrudelFlowSoundGroup = {
  label: string
  sounds: string[]
}

/** A sample a picker offers: the name code plays it by, and a readable name to show. */
export type StrudelFlowSampleOption = {
  value: string
  label: string
  /** The picker's family when the name cannot tell it, such as a host's named instrument. */
  familyId?: string
}

/** The host's samples under one heading, such as a drum machine, for the sample pickers. */
export type StrudelFlowSampleGroup = {
  label: string
  samples: StrudelFlowSampleOption[]
}

export type StrudelFlowPadData = StrudelFlowMuteFlag & {
  kind: 'pad'
  steps: number
  mode: 'arp' | 'chord'
  octave: number
  key: string
  scaleType: string
  grid: boolean[][]
  columnModifiers: Record<number, string>
}

export type StrudelFlowBeatsData = StrudelFlowMuteFlag & {
  kind: 'beats'
  /** How many of the sixteen steps play. */
  steps: number
  rows: StrudelFlowDrumRow[]
  /** Whether the variation picker under each step is shown. */
  showModifiers: boolean
  /** The drum bank every drum plays from, such as `RolandTR909`. */
  bank?: string
  /** Each drum is a lane of its own when this kit is cabled into an Arrange node. */
  separateLanes?: boolean
  /** Whether the drums show as text to edit, rather than as steps and knobs. */
  showText?: boolean
}

export type StrudelFlowChordsData = StrudelFlowMuteFlag & {
  kind: 'chords'
  key: string
  octave: number
  scaleType: 'major' | 'minor'
  chordProgression: number[]
  chordNotes?: number[][]
  /** Set when the code names its chords, `chord("<C Am F G>")`, rather than their scale degrees. */
  chordSymbols?: boolean
}

/** How a Notes node draws its notes: picked from the sound it plays, or one chosen by hand. */
export type StrudelFlowNotation =
  | 'auto'
  | 'grid'
  | 'guitar'
  | 'bass'
  | 'sheet'
  | 'piano'
  | 'names'
  | 'text'

/** The view a notation resolves to once Auto has looked at the sound. */
export type StrudelFlowNotationView = Exclude<StrudelFlowNotation, 'auto'>

/**
 * A `note("...")` line in mini notation, a `chord("...")` line of chord symbols, or an `n("...")`
 * line of scale degrees.
 */
export type StrudelFlowNotesData = StrudelFlowMuteFlag & {
  kind: 'notes'
  pattern: string
  /** Set for chord symbols (`chord("...")`) or scale degrees (`n("...")`); a note line leaves it out. */
  head?: 'chord' | 'n'
  notation: StrudelFlowNotation
  /** Shows the mini notation text beside a drawn notation; Mini notation itself always shows it. */
  showPattern?: boolean
}

/** Notes struck together, when they start in the bar and how long they last, in beats. */
export type StrudelFlowNoteEvent = {
  notes: string[]
  start: number
  beats: number
}

/** One cycle of a pattern, its events in time order. */
export type StrudelFlowNoteBar = StrudelFlowNoteEvent[]

/**
 * Reads a mini notation pattern into bars of notes. The host supplies it, since only the host
 * loads Strudel; a pattern that cannot be read gives no bars.
 */
export type StrudelFlowNoteReader = (
  pattern: string,
  beatsPerCycle: number
) => Promise<StrudelFlowNoteBar[]>

/** What a Notes node needs from the editor around it to draw its notation. */
export type StrudelFlowNotationContext = {
  readNoteBars: StrudelFlowNoteReader | null
  beatsPerCycle: number
  /** The sound a node's notes play, or an empty string when nothing sets one. */
  soundOf: (nodeId: string) => string
}

export type StrudelFlowTabInstrument = 'bass' | 'guitar'

/** A note as written: its letter, the semitones its accidentals add, its octave and its pitch. */
export type StrudelFlowSpelledNote = {
  letter: string
  alteration: number
  octave: number
  midiNote: number
}

export type StrudelFlowSheetClef = 'treble' | 'bass'

export type StrudelFlowSheetAccidental = 'sharp' | 'flat' | 'natural'

/** One five line staff: its clef, its top and bottom line, and the step its bottom line sits on. */
export type StrudelFlowSheetStaff = {
  clef: StrudelFlowSheetClef
  topY: number
  bottomY: number
  /** Diatonic steps from C0 to the note on the bottom line: E4 for treble, G2 for bass. */
  bottomStep: number
}

export type StrudelFlowSheetPoint = {
  x: number
  y: number
}

export type StrudelFlowSheetHead = {
  y: number
  /** The accidental written before the head, or null when the bar already implies it. */
  accidental: StrudelFlowSheetAccidental | null
  /** Short lines through or under a head above or below the staff. */
  ledgerYs: number[]
}

/** The notes of one staff struck together, drawn as heads on one stem. */
export type StrudelFlowSheetChord = {
  x: number
  staffIndex: number
  heads: StrudelFlowSheetHead[]
  /** A filled head is a quarter or shorter; an open one a half or a whole. */
  filled: boolean
  stem: StrudelFlowTabSegment | null
  flags: string[]
  dots: StrudelFlowSheetPoint[]
  isTriplet: boolean
  /** The heads ring on into the next chord of this staff, joined by ties. */
  tiedForward: boolean
}

/** A rest, drawn as a path, and the length its shape stands for. */
export type StrudelFlowSheetRest = {
  x: number
  staffIndex: number
  beats: number
  dotted: boolean
  isTriplet: boolean
  path: string
  /** A whole or half rest is a filled block; the others are strokes. */
  solid: boolean
}

/** Every mark of a piano sheet, in drawing units, ready for an SVG. */
export type StrudelFlowSheetLayout = {
  width: number
  height: number
  lineGap: number
  staves: StrudelFlowSheetStaff[]
  staffStartX: number
  staffEndX: number
  /** Where each bar ends; the bar lines run through every staff. */
  barEndXs: number[]
  chords: StrudelFlowSheetChord[]
  rests: StrudelFlowSheetRest[]
  ties: string[]
  brackets: StrudelFlowTabBracket[]
  bracketLabelY: number
}

/** Where a note is played: the staff line counted from the top (highest string), and the fret. */
export type StrudelFlowFretPosition = {
  lineIndex: number
  fret: number
}

/** A fret number on the staff, centred on its stem. */
export type StrudelFlowTabFret = StrudelFlowFretPosition & {
  x: number
  y: number
  /** Each digit's own centre, so two digits keep their gap whatever the font's spacing. */
  digits: { x: number; digit: string }[]
}

export type StrudelFlowTabSegment = {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** A stem in the rhythm row. */
export type StrudelFlowTabStem = {
  x: number
}

/** A block in the middle of the staff for a rest, faint so a tab reader passes over it. */
export type StrudelFlowTabRest = {
  x: number
  y: number
  width: number
  height: number
}

/** A triplet bracket under the stems it groups, and where its 3 goes. */
export type StrudelFlowTabBracket = {
  path: string
  labelX: number
}

/** Every mark of a tab staff, in drawing units, ready for an SVG. */
export type StrudelFlowTabLayout = {
  width: number
  height: number
  lineGap: number
  /** Each string's line, broken where a fret number sits on it, from the top string down. */
  strings: StrudelFlowTabSegment[][]
  barLines: StrudelFlowTabSegment[]
  frets: StrudelFlowTabFret[]
  stems: StrudelFlowTabStem[]
  rests: StrudelFlowTabRest[]
  /** Beams and flags; a flag is a beam reaching from one stem only. */
  beams: StrudelFlowTabSegment[]
  /** Arcs from a fret number to the stem where the note goes on ringing. */
  ties: string[]
  brackets: StrudelFlowTabBracket[]
  stemTop: number
  stemBottom: number
  bracketLabelY: number
}

/** An `s("...")` line of samples in mini notation. */
export type StrudelFlowSamplesData = StrudelFlowMuteFlag & {
  kind: 'samples'
  pattern: string
  /** Shows the mini notation text under the step editor. */
  showPattern?: boolean
}

/**
 * One step of a Samples line as its editor shows it: a rest, a sample, a bracketed group of
 * steps, or a piece of mini notation the editor has no control for, kept as text.
 */
export type StrudelFlowSampleStep =
  | { kind: 'rest' }
  | {
      kind: 'sound'
      /** The sample name, with a variant number such as `bd:3` when it has one. */
      sound: string
      /** What follows the name, such as `*2`, `@3` or `(3,8)`, or empty. */
      modifier: string
    }
  | {
      kind: 'group'
      /** `[a b]` squeezes its steps into one; `<a b>` plays one of them each cycle. */
      bracket: 'subdivide' | 'alternate'
      layers: StrudelFlowSampleLayer[]
      modifier: string
    }
  | { kind: 'text'; text: string }

/** Steps played one after another; layers separated by commas play together. */
export type StrudelFlowSampleLayer = StrudelFlowSampleStep[]

/** What a modifier does to a Samples step, which picks its icon and its menu group. */
export type StrudelFlowSampleModifierKind =
  | 'once'
  | 'faster'
  | 'repeat'
  | 'hold'
  | 'slower'
  | 'chance'
  | 'rhythm'

/** One modifier a Samples step can take, as its menu lists it. */
export type StrudelFlowSampleModifierOption = {
  value: string
  label: string
  kind: StrudelFlowSampleModifierKind
}

/** An instrument family the sample picker sorts samples into, with the names that belong to it. */
export type StrudelFlowSampleFamily = {
  id: string
  label: string
  /** A regular expression source matched against the lowercase sample name. */
  match: string
}

/** Where a node's code sits in the program, as character offsets. */
export type StrudelFlowCodeRange = {
  from: number
  to: number
}

/** A node's call in the program, with the node that wrote it. */
export type StrudelFlowNodeCodeRange = StrudelFlowCodeRange & { nodeId: string }

/** Any expression the other instruments cannot describe, kept verbatim. */
export type StrudelFlowCodeData = StrudelFlowMuteFlag & {
  kind: 'code'
  code: string
}

/**
 * An `arrange([4, intro], [8, verse])` line over the chains cabled into it. Each cycle lists the
 * parts that play together, by their place among the cables from top to bottom; none plays nothing.
 */
export type StrudelFlowArrangeData = {
  kind: 'arrange'
  sequence: StrudelFlowArrangeCell[][]
  /** What the song calls each part, such as `kick`, in the same order as the parts; may be shorter. */
  partNames?: string[]
}

/**
 * One part playing in one cycle. `calls` are the calls the song chains onto the part in that
 * section only, such as `.lpf(1500)` or `.gain(.2)`, kept as written.
 */
export type StrudelFlowArrangeCell = {
  part: number
  calls: string
}

/** A part a section of an arrange call plays: its code, and the calls that section chains onto it. */
export type StrudelFlowArrangeElement = {
  pattern: string
  calls: string
  /** The constant the part was declared as, when the section named one. */
  name?: string
}

export type StrudelFlowVoiceData = {
  kind: 'voice'
  sound: string
}

/** One chained call kept as written, such as `.mask("<1 0>")` or `.jux(rev)`. */
export type StrudelFlowCall = {
  method: string
  argument: string
}

/** One argument of a call the editor has controls for, as `config.ts` describes it. */
export type StrudelFlowCallParameter =
  | { kind: 'number'; label: string; min: number; max: number; step: number }
  | { kind: 'text'; label: string }
  | { kind: 'toggles'; label: string }

/** A call argument read into a control: a slider value, free text, or on and off steps. */
export type StrudelFlowCallField =
  | { kind: 'number'; label: string; min: number; max: number; step: number; value: number }
  | { kind: 'text'; label: string; value: string }
  | {
      kind: 'toggles'
      label: string
      steps: boolean[]
      /** Written `"<1 0>"`, one step per cycle, rather than `"1 0"` within one. */
      perCycle: boolean
      /** Written with repeats such as `1!40`, so the steps are written back as runs. */
      repeated?: boolean
    }

/** A chained call no dedicated node covers, such as `.jux(rev)`, as a node of its own. */
export type StrudelFlowEffectData = {
  kind: 'effect'
  calls: StrudelFlowCall[]
}

/** One argument of a documented function, with the control the node draws for it. */
export type StrudelFlowFunctionParameter =
  | {
      kind: 'number'
      name: string
      label: string
      min: number
      max: number
      step: number
      value: number
    }
  | { kind: 'boolean'; name: string; label: string; value: boolean }
  | { kind: 'text'; name: string; label: string; value: string }

/**
 * One documented Strudel function as a node: the call alone, with a control per argument. An
 * unconnected node writes `name(...)`; a connected one chains it as `.name(...)`.
 */
export type StrudelFlowFunctionData = {
  kind: 'function'
  name: string
  description: string
  docsUrl: string
  parameters: StrudelFlowFunctionParameter[]
}

/** A node drawn from a machine definition: each knob's value by control id. */
export type StrudelFlowMachineData = StrudelFlowMuteFlag & {
  kind: 'machine'
  machineId: string
  values: MachineValues
}

/** `.mask(...)`: which steps or cycles of the pattern play. The argument is kept as written. */
export type StrudelFlowMaskData = {
  kind: 'mask'
  argument: string
}

/** `.struct(...)`: which steps of the pattern hit, as `x` and `~`. The argument is kept as written. */
export type StrudelFlowStructData = {
  kind: 'struct'
  argument: string
}

/** `.slow(...)`: how many times longer each cycle lasts. */
export type StrudelFlowSlowData = {
  kind: 'slow'
  amount: number
}

/** `.voicing()`: spreads chord symbols into played notes. */
export type StrudelFlowVoicingData = {
  kind: 'voicing'
}

export type StrudelFlowVisualName =
  | 'pianoroll'
  | 'punchcard'
  | 'scope'
  | 'spiral'
  | 'pitchwheel'
  | 'spectrum'

/** One of Strudel's visuals: `._name()` draws under the line, `.name()` behind the code. */
export type StrudelFlowVisualizerData = {
  kind: 'visualizer'
  visual: StrudelFlowVisualName
  placement: 'inline' | 'background'
  /** The call's argument as written, such as `{ labels: 1 }`, or empty. */
  options: string
}

/** A name the user gave a node; the kind's own title is used while there is none. */
export type StrudelFlowNodeLabel = { label?: string }

export type StrudelFlowNodeData = (
  | StrudelFlowPadData
  | StrudelFlowBeatsData
  | StrudelFlowChordsData
  | StrudelFlowNotesData
  | StrudelFlowSamplesData
  | StrudelFlowCodeData
  | StrudelFlowArrangeData
  | StrudelFlowVoiceData
  | StrudelFlowMachineData
  | StrudelFlowMaskData
  | StrudelFlowStructData
  | StrudelFlowSlowData
  | StrudelFlowVoicingData
  | StrudelFlowVisualizerData
  | StrudelFlowEffectData
  | StrudelFlowFunctionData
) &
  StrudelFlowNodeLabel

export type StrudelFlowNodePosition = {
  x: number
  y: number
}

export type StrudelFlowNodeSize = {
  width: number
  height: number
}

export type StrudelFlowNode = {
  id: string
  type: string
  position: StrudelFlowNodePosition
  data: StrudelFlowNodeData
  /** Measured by Vue Flow while the canvas is open; never stored in the patch. */
  dimensions?: { width: number; height: number }
}

export type StrudelFlowEdge = {
  id: string
  source: string
  target: string
}

export type StrudelFlowPatch = {
  nodes: StrudelFlowNode[]
  edges: StrudelFlowEdge[]
  beatsPerMinute: number
  beatsPerCycle: number
  /** Statements that are not a pattern, such as `samples(...)` or `const cc = await midin(...)`. */
  setup: string
}

export type StrudelFlowCompilation = {
  code: string
  errorMessage: string | null
}

export type StrudelFlowNodeDefinition = {
  kind: StrudelFlowNodeKind
  /** Which built-in machine a machine node is drawn from. */
  machineId?: string
  title: string
  category: StrudelFlowNodeCategory
  description: string
}

export type StrudelFlowState = {
  nodes: Ref<StrudelFlowNode[]>
  edges: Ref<StrudelFlowEdge[]>
  beatsPerMinute: Ref<number>
  beatsPerCycle: Ref<number>
  compilation: ComputedRef<StrudelFlowCompilation>
  /** Adds a node; data replaces the kind's defaults, such as a Code node's code. */
  addNode: (kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData) => void
  /** Cuts a cable and puts a new node in its middle. */
  insertNodeIntoCable: (
    edgeId: string,
    kind: StrudelFlowNodeKind,
    data?: StrudelFlowNodeData
  ) => void
  /** Adds a node and cables the given node into it, when the patch allows that cable. */
  addNodeAfter: (
    sourceNodeId: string,
    kind: StrudelFlowNodeKind,
    data?: StrudelFlowNodeData
  ) => void
  /** Adds a saved rack: its nodes with fresh ids, and the cables between them. */
  addRack: (rack: StrudelFlowRack) => void
  updateNodeData: (nodeId: string, data: StrudelFlowNodeData) => void
  removeNode: (nodeId: string) => void
  /** Adds a cable when the same connection rules the canvas uses allow it. */
  connectNodes: (sourceNodeId: string, targetNodeId: string) => boolean
  setBeatsPerMinute: (beatsPerMinute: number) => void
  setBeatsPerCycle: (beatsPerCycle: number) => void
  resetPatch: () => void
  /**
   * Rebuilds the graph from code, reusing node positions where it can.
   * @returns false while the code has a syntax error and the graph was left as it was
   */
  loadCode: (code: string) => boolean
}

/** The nodes that make one part of an arrangement, whose Arrange lanes are named after it. */
export type StrudelFlowPartGroup = {
  id: string
  /** What the song calls the part, or the instrument that starts it when the song does not say. */
  name: string
  /** The node cabled into the Arrange node. */
  tailId: string
  arrangeId: string
  memberIds: string[]
  /** The title of each member, in the order they sit on the canvas. */
  titles: string[]
  /** The name of each Arrange lane this part gives: one, or one per drum for a kit. */
  laneNames: string[]
}

/** What the canvas draws for a part: one instrument panel holding the part's nodes. */
export type StrudelFlowPartPanelNode = {
  id: string
  type: 'partPanel'
  position: StrudelFlowNodePosition
  data: { kind: 'partPanel'; group: StrudelFlowPartGroup; members: StrudelFlowNode[] }
}

/** One block of a part's panel: some of the part's nodes drawn as a single section. */
export type StrudelFlowPartSection = {
  kind: 'notes' | 'rhythm' | 'voice' | 'machine' | 'other'
  title: string
  members: StrudelFlowNode[]
}

/** A node with its position and the size Vue Flow measured for it. */
export interface StrudelFlowMeasuredNode {
  id: string
  position: { x: number; y: number }
  dimensions: { width: number; height: number }
}

/** Where the canvas is panned and how far it is zoomed. */
export type StrudelFlowViewport = {
  x: number
  y: number
  zoom: number
}

/** Views the user saved, by the number key that recalls them. */
export type StrudelFlowSavedViews = Record<string, StrudelFlowViewport>

/** What a number key asks of the saved views. */
export type StrudelFlowViewRequest = { slot: string; action: 'save' | 'recall' }

/** The nodes and cables of a patch, which is all a graph edit reads and returns. */
export type StrudelFlowGraph = {
  nodes: StrudelFlowNode[]
  edges: StrudelFlowEdge[]
}

/** What a copy, paste or duplicate key asks of the selected nodes. */
export type StrudelFlowClipboardAction = 'copy' | 'paste' | 'duplicate'

/** The edge of a selection that nodes line up along. */
export type StrudelFlowAlignment = 'left' | 'top'

/** A node's settings saved under a name, to apply to another node of the same kind. */
export type StrudelFlowNodePreset = {
  name: string
  data: StrudelFlowNodeData
}

/** Saved presets, grouped by the kind of node they fit. */
export type StrudelFlowNodePresets = Record<string, StrudelFlowNodePreset[]>

/** What a node's activity light shows. */
export type StrudelFlowActivityState = 'idle' | 'active' | 'muted'

/** A change to one node's data. */
export type StrudelFlowNodeUpdate = { nodeId: string; data: StrudelFlowNodeData }

/** Whether each instrument was muted before an audition, so letting go can put it back. */
export type StrudelFlowAuditionSnapshot = Record<string, boolean>

/** What is wrong in the patch, keyed by the id of the node or cable it is wrong at. */
export type StrudelFlowGraphProblems = {
  nodes: Record<string, string>
  cables: Record<string, string>
}

/** A node's box on the canvas, in canvas units. */
export type StrudelFlowBox = { x: number; y: number; width: number; height: number }

/** Where a dragged node lines up with the others, and how far it has to move to sit on the line. */
export type StrudelFlowGuides = {
  /** The canvas x of a vertical guide line, or null when nothing lines up. */
  guideX: number | null
  /** The canvas y of a horizontal guide line, or null when nothing lines up. */
  guideY: number | null
  snapX: number
  snapY: number
}
