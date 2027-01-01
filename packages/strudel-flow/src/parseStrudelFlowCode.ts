import { readStrudelFlowArrangeSequence } from './arrangeGrid'
import { readStrudelFlowDrumKit } from './readDrumKit'
import { readStrudelFlowChordSymbols } from './chordSymbols'
import {
  isStringLiteral,
  isStrudelCodeSyntaxValid,
  isWrappedInParentheses,
  readCall,
  readStringLiteral,
  splitStatements,
  splitTopLevel,
  stripLineComments
} from './codeScanner'
import type { Call } from './codeScanner'
import {
  STRUDEL_FLOW_DEFAULT_BEATS_PER_CYCLE,
  STRUDEL_FLOW_MAX_ARRANGE_CYCLES,
  STRUDEL_FLOW_MAX_ARRANGE_PARTS,
  STRUDEL_FLOW_MAX_DRUM_ROWS,
  STRUDEL_FLOW_STEP_COUNT,
  STRUDEL_FLOW_VISUAL_OPTIONS,
  STRUDEL_FLOW_DEFAULT_BEATS_PER_MINUTE,
  STRUDEL_FLOW_KEY_OPTIONS,
  STRUDEL_FLOW_NODE_START_X,
  STRUDEL_FLOW_NODE_START_Y,
  STRUDEL_FLOW_PAD_MODIFIER_OPTIONS,
  STRUDEL_FLOW_SCALE_OPTIONS
} from './config'
import { doStrudelFlowNodesOverlap, getStrudelFlowNodeSize } from './layout'
import { matchEffectMachine, readInstrumentMachineHead } from './machines/readMachineCode'
import { createStrudelFlowDrumRow, isStrudelFlowInstrument } from './nodeDefaults'
import {
  inlineStrudelFlowPatternVariables,
  readStrudelFlowVariables,
  splitStrudelFlowArrangeSection
} from './patternVariables'
import { normalizeStrudelFlowBeatsPerCycle, normalizeStrudelFlowBeatsPerMinute } from './tempo'
import type {
  StrudelFlowArrangeCell,
  StrudelFlowBeatsData,
  StrudelFlowChordsData,
  StrudelFlowDrumRow,
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowNodeData,
  StrudelFlowNodeKind,
  StrudelFlowNodePosition,
  StrudelFlowPadData,
  StrudelFlowPatch,
  StrudelFlowVisualName
} from './types'

type Scale = Pick<StrudelFlowPadData, 'key' | 'octave' | 'scaleType'>

/** Instruments with the effects only they pass through, as one element of a `stack(...)`. */
type Branch = { instruments: StrudelFlowNodeData[]; effects: StrudelFlowNodeData[] }

/** Branches, then the effects every branch shares. */
type ParsedChain = { branches: Branch[]; effects: StrudelFlowNodeData[] }

type Tempo = { beatsPerMinute: number; beatsPerCycle: number }

type BuildState = {
  nodes: StrudelFlowNode[]
  edges: StrudelFlowEdge[]
  reusable: StrudelFlowNode[]
  layoutPositions: Record<string, StrudelFlowNodePosition>
  rowTop: number
}

const ROW_GAP = 48
const CALL_ROW_HEIGHT = 40
// The Calls label above the rows and the Add call button under them.
const CALL_LIST_HEIGHT = 64
const COLUMN_SPACING = 96
const DEFAULT_SCALE: Scale = { key: 'C', octave: 3, scaleType: 'major' }
const REST_TOKEN = '~'
// Every visual has an inline `_name` and a background `name` call.
const VISUAL_CALLS = new Map<string, StrudelFlowVisualName>(
  STRUDEL_FLOW_VISUAL_OPTIONS.map((option) => option.value).flatMap((visual) => [
    [`_${visual}`, visual],
    [visual, visual]
  ])
)
const DRUM_TOKEN_PATTERN = /^(\d*[A-Za-z]\w*(?::\d+)?)(![2-4]|\/[2-4]|@[2-4]|\*[2-4])?$/
const KEY_ALIASES: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' }
const VOICE_CALLS = new Set(['sound', 's'])
const MASK_CALL = 'mask'
const STRUCT_CALL = 'struct'
const SLOW_CALL = 'slow'
const VOICING_CALL = 'voicing'
const MIN_CALLS_TO_OVERRIDE_STANDALONE = 2
const SAMPLE_HEADS = new Set(['s', 'sound'])
const CHORD_HEAD = 'chord'
const LABEL_PATTERN = /^(_?\$|[A-Z_a-z]\w*)\s*:(?!:)\s*/
const SETUP_PATTERN = /^(const|let|var|function|async|await|import|class)\b/
const TEMPO_PATTERN = /^setc(pm|ps)\s*\(([^)]*)\)$/

const readNumber = (argument: string): number | null => {
  const value = Number(argument.trim())
  return argument.trim().length > 0 && Number.isFinite(value) ? value : null
}

const unwrapParentheses = (expression: string): string | null =>
  isWrappedInParentheses(expression) ? expression.slice(1, -1).trim() : null

const readScale = (scale: string): Scale => {
  const match = /^([A-G][#b]?)(-?\d+):(.+)$/.exec(scale)
  if (match === null) {
    return DEFAULT_SCALE
  }
  const key = KEY_ALIASES[match[1]] ?? match[1]
  return {
    key: STRUDEL_FLOW_KEY_OPTIONS.some((option) => option.value === key) ? key : 'C',
    octave: Math.min(8, Math.max(1, Number(match[2]))),
    scaleType: STRUDEL_FLOW_SCALE_OPTIONS.some((option) => option.value === match[3])
      ? match[3]
      : 'major'
  }
}

const readPadStep = (step: string): { notes: number[]; modifier: string } | null => {
  const match = /^\[([^\]]*)](![2-4]|\/[2-4]|@[2-4]|\*[2-4])?$/.exec(step)
  if (match === null) {
    return null
  }
  const notes = match[1]
    .split(/[\s,]+/)
    .filter((note) => note.length > 0 && note !== '~')
    .map(Number)
  if (notes.some((note) => !Number.isInteger(note) || note < 0 || note > 7)) {
    return null
  }
  const modifier = STRUDEL_FLOW_PAD_MODIFIER_OPTIONS.some((option) => option.value === match[2])
    ? (match[2] ?? '')
    : ''
  return { notes, modifier }
}

const readPad = (pattern: string, scale: Scale): StrudelFlowPadData | null => {
  const stepTexts = splitTopLevel(pattern, ' ')
  const steps = stepTexts.map(readPadStep)
  if (steps.length === 0 || steps.length > 16 || steps.some((step) => step === null)) {
    return null
  }
  const parsedSteps = steps.filter((step): step is NonNullable<typeof step> => step !== null)
  return {
    kind: 'pad',
    steps: parsedSteps.length,
    mode: pattern.includes(',') ? 'chord' : 'arp',
    ...scale,
    grid: Array.from({ length: 16 }, (_, stepIndex) =>
      Array.from(
        { length: 8 },
        (_, noteIndex) => parsedSteps[stepIndex]?.notes.includes(noteIndex) ?? false
      )
    ),
    columnModifiers: Object.fromEntries(
      parsedSteps.flatMap((step, stepIndex) =>
        step.modifier.length > 0 ? [[stepIndex, step.modifier]] : []
      )
    )
  }
}

const readChordStep = (chord: string): number[] | null => {
  if (chord === '~') {
    return []
  }
  const match = /^\[([^\]]*)]$/.exec(chord)
  if (match === null) {
    return null
  }
  const notes = splitTopLevel(match[1], ',').map(Number)
  return notes.every((note) => Number.isInteger(note) && note >= 0 && note < 28) ? notes : null
}

const readChords = (pattern: string, scale: Scale): StrudelFlowChordsData | null => {
  if (!pattern.startsWith('<') || !pattern.endsWith('>')) {
    return null
  }
  const chords = splitTopLevel(pattern.slice(1, -1), ' ').map(readChordStep)
  if (chords.length === 0 || chords.length > 16 || chords.some((chord) => chord === null)) {
    return null
  }
  const parsedChords = chords.filter((chord): chord is number[] => chord !== null)
  const progression = parsedChords.map((chord) => (chord[0] ?? 0) % 7)
  const isHandEdited = parsedChords.some(
    (chord, index) =>
      chord.join(',') !== [0, 2, 4].map((step) => step + progression[index]).join(',')
  )
  return {
    kind: 'chords',
    key: scale.key,
    octave: scale.octave,
    scaleType: scale.scaleType === 'minor' ? 'minor' : 'major',
    chordProgression: progression,
    ...(isHandEdited ? { chordNotes: parsedChords } : {})
  }
}

type DrumHit = { sound: string; modifier: string }

const toBeats = (rows: StrudelFlowDrumRow[], steps: number): StrudelFlowBeatsData => ({
  kind: 'beats',
  steps,
  rows,
  showModifiers: rows.some((row) => Object.keys(row.modifiers).length > 0)
})

// One step of a flat sample line: a rest, a sample with an optional variation, or several
// samples hit together as `[bd,hh]`.
const readDrumStep = (token: string): DrumHit[] | null => {
  if (token === REST_TOKEN) {
    return []
  }
  const together = /^\[([^\]]+)]$/.exec(token)
  const hits = (together === null ? [token] : together[1].split(',')).map((part) =>
    DRUM_TOKEN_PATTERN.exec(part.trim())
  )
  return hits.every((hit) => hit !== null)
    ? hits.map((hit) => ({ sound: hit?.[1] ?? '', modifier: hit?.[2] ?? '' }))
    : null
}

/**
 * A flat sample line, `s("bd ~ cp*2 ~")`, as one Beats track per sample. Anything richer, such
 * as sub-sequences, alternation or euclidean rhythms, is left to a Samples node.
 * @param head - the `s(...)` or `sound(...)` call
 * @returns the beats, or null when the line is not a plain step sequence
 */
const readDrumLine = (head: Call): StrudelFlowBeatsData | null => {
  if (!SAMPLE_HEADS.has(head.name) || !isStringLiteral(head.argument)) {
    return null
  }
  const tokens = readStringLiteral(head.argument).trim().split(/\s+/)
  const steps = tokens.map(readDrumStep)
  if (tokens.length > STRUDEL_FLOW_STEP_COUNT || steps.some((step) => step === null)) {
    return null
  }
  const hitsByStep = steps.map((step) => step ?? [])
  const sounds = [...new Set(hitsByStep.flat().map((hit) => hit.sound))]
  if (sounds.length === 0 || sounds.length > STRUDEL_FLOW_MAX_DRUM_ROWS) {
    return null
  }
  return toBeats(
    sounds.map((sound) => ({
      ...createStrudelFlowDrumRow(sound),
      steps: Array.from({ length: STRUDEL_FLOW_STEP_COUNT }, (_, stepIndex) =>
        (hitsByStep[stepIndex] ?? []).some((hit) => hit.sound === sound)
      ),
      modifiers: Object.fromEntries(
        hitsByStep.flatMap((hits, stepIndex) =>
          hits
            .filter((hit) => hit.sound === sound && hit.modifier.length > 0)
            .map((hit) => [stepIndex, hit.modifier])
        )
      )
    })),
    tokens.length
  )
}

// The older shape the editor wrote, `s("bd").struct("1 ~ ...")`, still reads as a track.
const readStructDrumRow = (
  head: Call,
  structCall: Call | undefined
): StrudelFlowBeatsData | null => {
  if (!SAMPLE_HEADS.has(head.name) || structCall === undefined || !isStringLiteral(head.argument)) {
    return null
  }
  const sound = readStringLiteral(head.argument)
  const steps = readStringLiteral(structCall.argument).split(/\s+/)
  if (!DRUM_TOKEN_PATTERN.test(sound) || steps.length > STRUDEL_FLOW_STEP_COUNT) {
    return null
  }
  const hits = steps.flatMap((step, stepIndex) => (step === '1' ? [stepIndex] : []))
  return toBeats([createStrudelFlowDrumRow(sound, hits)], steps.length)
}

const singleBeats = (branch: Branch): StrudelFlowBeatsData | null => {
  const [instrument] = branch.instruments
  return branch.instruments.length === 1 &&
    branch.effects.length === 0 &&
    instrument?.kind === 'beats' &&
    instrument.muted !== true
    ? instrument
    : null
}

// Neighbouring tracks of the same length in one stack are one Beats node, which is what a
// Beats node with several tracks compiles to.
const mergeBeatsBranches = (branches: Branch[]): Branch[] =>
  branches.reduce<Branch[]>((merged, branch) => {
    const previous = merged.at(-1)
    const previousBeats = previous === undefined ? null : singleBeats(previous)
    const beats = singleBeats(branch)
    if (
      previousBeats === null ||
      beats === null ||
      previousBeats.steps !== beats.steps ||
      previousBeats.rows.length + beats.rows.length > STRUDEL_FLOW_MAX_DRUM_ROWS
    ) {
      return [...merged, branch]
    }
    return [
      ...merged.slice(0, -1),
      instrumentBranch(toBeats([...previousBeats.rows, ...beats.rows], beats.steps))
    ]
  }, [])

const stripParentheses = (expression: string): string => {
  const inner = unwrapParentheses(expression.trim())
  return inner === null ? expression.trim() : stripParentheses(inner)
}

// Stored without its outer parentheses: compiling adds them back, so they never pile up.
const codeInstrument = (code: string): StrudelFlowNodeData => ({
  kind: 'code',
  code: stripParentheses(code)
})

const withMuted = (data: StrudelFlowNodeData, muted: boolean): StrudelFlowNodeData =>
  muted && isStrudelFlowInstrument(data) ? Object.assign({}, data, { muted: true }) : data

const instrumentBranch = (instrument: StrudelFlowNodeData): Branch => ({
  instruments: [instrument],
  effects: []
})

// An element with effects of its own keeps them on its branch; a nested stack with shared
// effects has no flat shape here, so it stays one Code instrument.
const readStackElement = (element: string): Branch[] => {
  const chain = readChain(element)
  if (chain.effects.length === 0) {
    return chain.branches
  }
  const [onlyBranch] = chain.branches
  return chain.branches.length === 1 && onlyBranch !== undefined
    ? [{ ...onlyBranch, effects: [...onlyBranch.effects, ...chain.effects] }]
    : [instrumentBranch(codeInstrument(element))]
}

const muteBranches = (branches: Branch[], muted: boolean): Branch[] =>
  branches.map((branch) => ({
    ...branch,
    instruments: branch.instruments.map((instrument) => withMuted(instrument, muted))
  }))

// The drums of a stack are one kit in the place of its first drum, each keeping the calls the song
// wrote on it, so the stack plays what it did.
const readStack = (argument: string): Branch[] => {
  const elements = splitTopLevel(argument, ',')
  const gathered = readStrudelFlowDrumKit(elements, false)
  if (gathered === null) {
    return mergeBeatsBranches(elements.flatMap(readStackElement))
  }
  const [firstDrum = 0] = gathered.laneIndexes
  return elements.flatMap((element, index) =>
    index === firstDrum
      ? [instrumentBranch(gathered.kit)]
      : gathered.laneIndexes.includes(index)
        ? []
        : readStackElement(element)
  )
}

const readNotesHead = (head: Call, calls: Call[]): StrudelFlowNodeData | null => {
  const scaleCall = calls.find((call) => call.name === 'scale')
  if (head.name !== 'n' || scaleCall === undefined || !isStringLiteral(head.argument)) {
    return null
  }
  const pattern = readStringLiteral(head.argument)
  const scale = readScale(readStringLiteral(scaleCall.argument))
  return pattern.startsWith('<') ? readChords(pattern, scale) : readPad(pattern, scale)
}

const readMiniNotationHead = (head: Call): StrudelFlowNodeData | null => {
  if (!isStringLiteral(head.argument)) {
    return null
  }
  if (head.name === 'note') {
    return { kind: 'notes', pattern: readStringLiteral(head.argument), notation: 'auto' }
  }
  const chordSymbols =
    head.name === CHORD_HEAD ? readStrudelFlowChordSymbols(readStringLiteral(head.argument)) : null
  if (chordSymbols !== null) {
    return chordSymbols
  }
  if (head.name === CHORD_HEAD) {
    return {
      kind: 'notes',
      pattern: readStringLiteral(head.argument),
      notation: 'names',
      head: CHORD_HEAD
    }
  }
  return SAMPLE_HEADS.has(head.name)
    ? { kind: 'samples', pattern: readStringLiteral(head.argument) }
    : null
}

const withoutFirst = (calls: Call[], name: string): Call[] => {
  const index = calls.findIndex((call) => call.name === name)
  return index === -1 ? calls : [...calls.slice(0, index), ...calls.slice(index + 1)]
}

// `arrange([4, intro], [8, verse])`: each part becomes a branch of its own, cabled into an Arrange
// node that picks the part for every cycle. A section it cannot read keeps the call as code.
const readArrangeParts = (
  argument: string,
  variables: Map<string, string>
): { branches: Branch[]; names: string[]; sequence: StrudelFlowArrangeCell[][] } | null => {
  const sections = splitTopLevel(argument, ',').map((text) => {
    const inner = /^\[([\S\s]*)]$/.exec(text.trim())?.[1]
    const [cyclesText, pattern, ...rest] = inner === undefined ? [] : splitTopLevel(inner, ',')
    const cycles = Number(cyclesText)
    return pattern === undefined ||
      rest.length > 0 ||
      !Number.isInteger(cycles) ||
      cycles < 1 ||
      cycles > STRUDEL_FLOW_MAX_ARRANGE_CYCLES
      ? null
      : { cycles, elements: splitStrudelFlowArrangeSection(pattern, variables) }
  })
  if (sections.length === 0 || sections.some((section) => section === null)) {
    return null
  }
  const { parts, names, sequence } = readStrudelFlowArrangeSequence(
    sections.filter((section): section is NonNullable<typeof section> => section !== null)
  )
  if (parts.length === 0 || parts.length > STRUDEL_FLOW_MAX_ARRANGE_PARTS) {
    return null
  }
  const spelledOut = parts.map((part) => inlineStrudelFlowPatternVariables(part, variables))
  return gatherDrumLanes({
    branches: spelledOut.map(readArrangePart),
    spelledOut,
    names,
    sequence
  })
}

// The drums of a song become one kit that comes first, and its drums are the first lanes, so the
// cells that named a part by position name it by its new one.
const gatherDrumLanes = (arrangement: {
  branches: Branch[]
  spelledOut: string[]
  names: string[]
  sequence: StrudelFlowArrangeCell[][]
}): { branches: Branch[]; names: string[]; sequence: StrudelFlowArrangeCell[][] } => {
  const gathered = readStrudelFlowDrumKit(arrangement.spelledOut, true)
  if (gathered === null) {
    return arrangement
  }
  const otherIndexes = arrangement.branches.flatMap((_, index) =>
    gathered.laneIndexes.includes(index) ? [] : [index]
  )
  const laneOrder = [...gathered.laneIndexes, ...otherIndexes]
  return {
    branches: [
      instrumentBranch(gathered.kit),
      ...otherIndexes.map((index) => arrangement.branches[index] as Branch)
    ],
    names: laneOrder.map((index) => arrangement.names[index] ?? ''),
    sequence: arrangement.sequence.map((cycle) =>
      cycle
        .map((cell) => ({ ...cell, part: laneOrder.indexOf(cell.part) }))
        .sort((first, second) => first.part - second.part)
    )
  }
}

// A part that is one instrument with its own effects shows as those nodes; anything wider, such
// as a stack, stays one Code node so the part keeps a single cable.
const readArrangePart = (part: string): Branch => {
  const branches = readStackElement(part)
  const [branch] = branches
  return branches.length === 1 && branch?.instruments.length === 1
    ? branch
    : instrumentBranch(codeInstrument(part))
}

const readHead = (
  headText: string,
  calls: Call[],
  variables: Map<string, string>
): { branches: Branch[]; remaining: Call[]; effects?: StrudelFlowNodeData[] } => {
  const head = readCall(headText)
  if (head === null) {
    return { branches: [instrumentBranch(codeInstrument(headText))], remaining: calls }
  }
  const instrumentMachine = readInstrumentMachineHead(head, calls)
  if (instrumentMachine !== null) {
    return {
      branches: [instrumentBranch(instrumentMachine.data)],
      remaining: instrumentMachine.remaining
    }
  }
  const structBeats = readStructDrumRow(
    head,
    calls.find((call) => call.name === 'struct')
  )
  if (structBeats !== null) {
    return { branches: [instrumentBranch(structBeats)], remaining: withoutFirst(calls, 'struct') }
  }
  const scaled = readNotesHead(head, calls)
  if (scaled !== null) {
    return { branches: [instrumentBranch(scaled)], remaining: withoutFirst(calls, 'scale') }
  }
  if (head.name === 'stack') {
    return { branches: readStack(head.argument), remaining: calls }
  }
  const arrangement = head.name === 'arrange' ? readArrangeParts(head.argument, variables) : null
  if (arrangement !== null) {
    return {
      branches: arrangement.branches,
      remaining: calls,
      effects: [{ kind: 'arrange', sequence: arrangement.sequence, partNames: arrangement.names }]
    }
  }
  const drumLine = readDrumLine(head)
  if (drumLine !== null) {
    return { branches: [instrumentBranch(drumLine)], remaining: calls }
  }
  const miniNotation = readMiniNotationHead(head)
  return {
    branches: [instrumentBranch(miniNotation ?? codeInstrument(headText))],
    remaining: calls
  }
}

// A call no dedicated node covers gets an Effect node of its own, never a place on the node
// before it, so every node shows only what it controls.
const addGenericCall = (state: ParsedChain, call: Call): ParsedChain => ({
  ...state,
  effects: [
    ...state.effects,
    { kind: 'effect', calls: [{ method: call.name, argument: call.argument }] }
  ]
})

// The calls whose argument one node reads whole; each returns null when it cannot.
const PATTERN_ARGUMENT_NODES: Record<string, (call: Call) => StrudelFlowNodeData | null> = {
  [MASK_CALL]: (call) =>
    call.argument.length > 0 ? { kind: 'mask', argument: call.argument } : null,
  [STRUCT_CALL]: (call) =>
    call.argument.length > 0 ? { kind: 'struct', argument: call.argument } : null,
  [SLOW_CALL]: (call) => {
    const amount = readNumber(call.argument)
    return amount === null ? null : { kind: 'slow', amount }
  },
  [VOICING_CALL]: (call) => (call.argument.length === 0 ? { kind: 'voicing' } : null)
}

const readVoiceOrVisual = (call: Call): StrudelFlowNodeData | null => {
  if (VOICE_CALLS.has(call.name) && isStringLiteral(call.argument)) {
    return { kind: 'voice', sound: readStringLiteral(call.argument) }
  }
  const visual = VISUAL_CALLS.get(call.name)
  return visual === undefined
    ? null
    : {
        kind: 'visualizer',
        visual,
        placement: call.name.startsWith('_') ? 'inline' : 'background',
        options: call.argument
      }
}

// A mask, a struct, a slow, a voicing, a voice and a visual each get a node of their own,
// whatever comes before them; a mask whatever its argument, since it decides what plays at all.
const readStandaloneEffect = (call: Call): StrudelFlowNodeData | null =>
  PATTERN_ARGUMENT_NODES[call.name]?.(call) ?? readVoiceOrVisual(call)

// The effect machine that explains the most calls from the front of the run reads them together,
// such as `.lpf(800).lpq(4)` as one Filter. A voice or visual call stands alone unless a machine
// reads it together with others, so a bare `.s("sawtooth")` stays a Voice and `.s("sawtooth")`
// followed by a filter and an envelope is a Poly synth.
const readEffectMachineAt = (calls: Call[]): ReturnType<typeof matchEffectMachine> => {
  const match = matchEffectMachine(calls)
  const [first] = calls
  const isStandalone = first !== undefined && readStandaloneEffect(first) !== null
  return match !== null && (!isStandalone || match.consumed >= MIN_CALLS_TO_OVERRIDE_STANDALONE)
    ? match
    : null
}

const addSingleCall = (state: ParsedChain, call: Call): ParsedChain => {
  const standalone = readStandaloneEffect(call)
  return standalone === null
    ? addGenericCall(state, call)
    : { ...state, effects: [...state.effects, standalone] }
}

const addCalls = (state: ParsedChain, calls: Call[]): ParsedChain => {
  const [call] = calls
  if (call === undefined) {
    return state
  }
  const match = readEffectMachineAt(calls)
  return match === null
    ? addCalls(addSingleCall(state, call), calls.slice(1))
    : addCalls({ ...state, effects: [...state.effects, match.data] }, calls.slice(match.consumed))
}

const applyCalls = (chain: ParsedChain, calls: Call[]): ParsedChain => {
  const muted = calls.some((call) => call.name === 'hush')
  const applied = addCalls(
    chain,
    calls.filter((call) => call.name !== 'hush')
  )
  return { branches: muteBranches(applied.branches, muted), effects: applied.effects }
}

/**
 * Reads one pattern expression into its instrument branches and the effects after them. A
 * call the editor has a node for becomes that node, any other call an Effect node of its
 * own, and a head it cannot read stays a Code instrument.
 * @param expression - one pattern, such as `note("c e").lpf(800).fast(2)`
 * @param variables - the program's constants, so an arrange can read the parts it names
 * @returns the branches and the shared effects in signal order
 */
const readChain = (expression: string, variables: Map<string, string> = new Map()): ParsedChain => {
  const segments = splitTopLevel(expression, '.')
  const calls = segments.slice(1).map(readCall)
  if (segments.length === 0 || calls.some((call) => call === null)) {
    return { branches: [instrumentBranch(codeInstrument(expression))], effects: [] }
  }
  const chainedCalls = calls.filter((call): call is Call => call !== null)
  const inner = unwrapParentheses(segments[0])
  if (inner !== null) {
    return applyCalls(readChain(inner, variables), chainedCalls)
  }
  const head = readHead(
    segments[0],
    chainedCalls.filter((call) => call.name !== 'hush'),
    variables
  )
  const isMuted = chainedCalls.some((call) => call.name === 'hush')
  return applyCalls(
    { branches: head.branches, effects: head.effects ?? [] },
    isMuted ? [...head.remaining, { name: 'hush', argument: '' }] : head.remaining
  )
}

const readTempoValue = (argument: string): number[] =>
  argument.split('/').map((part) => Number(part.trim()))

const readTempo = (statement: string): Tempo | null => {
  const match = TEMPO_PATTERN.exec(statement)
  if (match === null) {
    return null
  }
  const values = readTempoValue(match[2])
  if (values.some((value) => !Number.isFinite(value) || value <= 0)) {
    return null
  }
  if (match[1] === 'pm' && values.length === 2) {
    return {
      beatsPerMinute: normalizeStrudelFlowBeatsPerMinute(values[0]),
      beatsPerCycle: normalizeStrudelFlowBeatsPerCycle(values[1])
    }
  }
  const quotient = values.slice(1).reduce((result, divisor) => result / divisor, values[0])
  const cyclesPerMinute = match[1] === 'pm' ? quotient : quotient * 60
  return {
    beatsPerMinute: normalizeStrudelFlowBeatsPerMinute(
      cyclesPerMinute * STRUDEL_FLOW_DEFAULT_BEATS_PER_CYCLE
    ),
    beatsPerCycle: STRUDEL_FLOW_DEFAULT_BEATS_PER_CYCLE
  }
}

type Program = {
  blocks: { expression: string; muted: boolean }[]
  setup: string[]
  tempo: Tempo
}

// Strudel plays every labelled block; without one, it plays the program's last expression.
const readProgram = (code: string): Program => {
  const statements = splitStatements(stripLineComments(code))
  const tempo = statements.map(readTempo).find((value): value is Tempo => value !== null) ?? {
    beatsPerMinute: STRUDEL_FLOW_DEFAULT_BEATS_PER_MINUTE,
    beatsPerCycle: STRUDEL_FLOW_DEFAULT_BEATS_PER_CYCLE
  }
  const others = statements.filter((statement) => readTempo(statement) === null)
  const labelled = others.filter((statement) => LABEL_PATTERN.test(statement))
  if (labelled.length > 0) {
    return {
      blocks: labelled.map((statement) => ({
        expression: statement.replace(LABEL_PATTERN, ''),
        muted: statement.startsWith('_')
      })),
      setup: others.filter((statement) => !LABEL_PATTERN.test(statement)),
      tempo
    }
  }
  const last = others.at(-1)
  const lastIsPattern = last !== undefined && !SETUP_PATTERN.test(last)
  return {
    blocks: lastIsPattern ? [{ expression: last, muted: false }] : [],
    setup: lastIsPattern ? others.slice(0, -1) : others,
    tempo
  }
}

const takeReusable = (
  state: BuildState,
  kind: StrudelFlowNodeKind
): { node: StrudelFlowNode | null; reusable: StrudelFlowNode[] } => {
  const index = state.reusable.findIndex((node) => node.data.kind === kind)
  return index === -1
    ? { node: null, reusable: state.reusable }
    : {
        node: state.reusable[index],
        reusable: [...state.reusable.slice(0, index), ...state.reusable.slice(index + 1)]
      }
}

// The code says nothing about how a node is drawn, so a reused node keeps its notation, as long
// as it drew the same kind of line: chord symbols only read as names or text.
const keepNotation = (
  data: StrudelFlowNodeData,
  reused: StrudelFlowNode | null
): StrudelFlowNodeData =>
  data.kind === 'notes' && reused?.data.kind === 'notes' && reused.data.head === data.head
    ? {
        ...data,
        notation: reused.data.notation,
        ...(reused.data.showPattern === true ? { showPattern: true } : {})
      }
    : data

// A name the user gave a node is not in the code either, so it travels with the reused node.
const keepDrawingChoices = (
  data: StrudelFlowNodeData,
  reused: StrudelFlowNode | null
): StrudelFlowNodeData => {
  const drawn = keepNotation(data, reused)
  return reused?.data.label === undefined ? drawn : { ...drawn, label: reused.data.label }
}

const nextNodeId = (kind: StrudelFlowNodeKind, nodes: StrudelFlowNode[]): string => {
  const usedIds = new Set(nodes.map((node) => node.id))
  const index =
    Array.from({ length: nodes.length + 1 }, (_, offset) => offset + 1).find(
      (candidate) => !usedIds.has(`${kind}-${candidate}`)
    ) ?? nodes.length + 1
  return `${kind}-${index}`
}

const placeNode = (
  state: BuildState,
  data: StrudelFlowNodeData,
  fallbackPosition: StrudelFlowNodePosition
): { state: BuildState; nodeId: string } => {
  const reused = takeReusable(state, data.kind)
  const nodeId = nextNodeId(data.kind, state.nodes)
  return {
    nodeId,
    state: {
      ...state,
      reusable: reused.reusable,
      layoutPositions:
        reused.node === null
          ? state.layoutPositions
          : { ...state.layoutPositions, [nodeId]: fallbackPosition },
      nodes: [
        ...state.nodes,
        {
          id: nodeId,
          type: 'strudel',
          position: reused.node?.position ?? fallbackPosition,
          data: keepDrawingChoices(data, reused.node)
        }
      ]
    }
  }
}

const connect = (state: BuildState, source: string, target: string): BuildState => ({
  ...state,
  edges: [...state.edges, { id: `${source}-${target}`, source, target }]
})

const callListHeight = (data: StrudelFlowNodeData): number =>
  data.kind === 'effect' ? CALL_LIST_HEIGHT + data.calls.length * CALL_ROW_HEIGHT : 0

const heightOf = (data: StrudelFlowNodeData): number =>
  getStrudelFlowNodeSize(data.kind).height + callListHeight(data) + ROW_GAP

const branchHeight = (branch: Branch): number =>
  Math.max(
    branch.instruments.reduce((height, data) => height + heightOf(data), 0),
    ...branch.effects.map(heightOf)
  )

type ChainPlacement = { state: BuildState; previousIds: string[]; nextX: number }

const widthOf = (data: StrudelFlowNodeData): number => getStrudelFlowNodeSize(data.kind).width

// Places nodes left to right from an x position, each fed by the ones before it, and spaced by
// their own widths so a wide node such as Beats never sits under its neighbour.
const placeInRow = (
  placement: ChainPlacement,
  effects: StrudelFlowNodeData[],
  y: number
): ChainPlacement =>
  effects.reduce((result, data) => {
    const placed = placeNode(result.state, data, { x: result.nextX, y })
    return {
      state: result.previousIds.reduce(
        (connected, sourceId) => connect(connected, sourceId, placed.nodeId),
        placed.state
      ),
      previousIds: [placed.nodeId],
      nextX: result.nextX + widthOf(data) + COLUMN_SPACING
    }
  }, placement)

const placeBranch = (state: BuildState, branch: Branch, y: number): ChainPlacement => {
  const placedInstruments = branch.instruments.reduce(
    (result, data) => {
      const placed = placeNode(result.state, data, { x: STRUDEL_FLOW_NODE_START_X, y: result.y })
      return {
        state: placed.state,
        previousIds: [...result.previousIds, placed.nodeId],
        y: result.y + heightOf(data)
      }
    },
    { state, previousIds: [] as string[], y }
  )
  const instrumentsWidth = Math.max(0, ...branch.instruments.map(widthOf))
  return placeInRow(
    {
      state: placedInstruments.state,
      previousIds: placedInstruments.previousIds,
      nextX: STRUDEL_FLOW_NODE_START_X + instrumentsWidth + COLUMN_SPACING
    },
    branch.effects,
    y
  )
}

// One block lays out as a row: its branches stacked in the first columns, then each shared
// effect one column further right, so the cables read left to right in signal order.
const addChain = (state: BuildState, chain: ParsedChain): BuildState => {
  const placedBranches = chain.branches.reduce(
    (result, branch) => {
      const placed = placeBranch(result.state, branch, result.y)
      return {
        state: placed.state,
        tails: [...result.tails, ...placed.previousIds],
        y: result.y + branchHeight(branch),
        rightEdge: Math.max(result.rightEdge, placed.nextX)
      }
    },
    { state, tails: [] as string[], y: state.rowTop, rightEdge: STRUDEL_FLOW_NODE_START_X }
  )
  const placed = placeInRow(
    {
      state: placedBranches.state,
      previousIds: placedBranches.tails,
      nextX: placedBranches.rightEdge
    },
    chain.effects,
    state.rowTop
  )
  const sharedHeight = Math.max(0, ...chain.effects.map(heightOf))
  return {
    ...placed.state,
    rowTop: Math.max(placedBranches.y, state.rowTop + sharedHeight)
  }
}

// A reused position keeps the user's arrangement through a code edit, but one carried over from
// an unrelated program, such as a freshly loaded song, can land on a node the new layout placed.
// That node goes back to its layout position, which can in turn clash with another reused one.
const settleReusedPositions = (
  nodes: StrudelFlowNode[],
  layoutPositions: Record<string, StrudelFlowNodePosition>
): StrudelFlowNode[] => {
  const isReused = (node: StrudelFlowNode): boolean => node.id in layoutPositions
  const clashing = nodes.find(
    (node) =>
      isReused(node) &&
      nodes.some((other) => !isReused(other) && doStrudelFlowNodesOverlap(node, other))
  )
  if (clashing === undefined) {
    return nodes
  }
  const { [clashing.id]: layoutPosition, ...remaining } = layoutPositions
  return settleReusedPositions(
    nodes.map((node) => (node.id === clashing.id ? { ...node, position: layoutPosition } : node)),
    remaining
  )
}

// Positions carry over only between edits of the same program. Matching by kind in order across
// a different set of nodes, such as a freshly loaded song, hands nodes positions meant for other
// ones and scatters the graph, so a changed set of nodes takes the layout instead.
const hasSameNodeKinds = (nodes: StrudelFlowNode[], others: StrudelFlowNode[]): boolean => {
  const kindsOf = (list: StrudelFlowNode[]): string =>
    list
      .map((node) => node.data.kind)
      .sort()
      .join(',')
  return kindsOf(nodes) === kindsOf(others)
}

/**
 * Rebuilds a flow patch from Strudel code, so whatever the code editor holds also shows as a
 * graph. Recognised calls become their dedicated nodes, any other chained call a generic Effect
 * node, an unreadable pattern head a Code node, and statements that are not patterns stay in
 * the patch's setup, so compiling the result never loses a sound.
 * @param code - the code editor's current program
 * @param existingNodes - nodes whose positions should be reused, matched by kind in order
 * @returns the parsed patch, or null while the code has a syntax error
 */
export const parseStrudelFlowCode = (
  code: string,
  existingNodes: StrudelFlowNode[] = []
): StrudelFlowPatch | null => {
  if (!isStrudelCodeSyntaxValid(code)) {
    return null
  }
  const program = readProgram(code)
  const variables = readStrudelFlowVariables(program.setup)
  const build = (reusable: StrudelFlowNode[]): BuildState =>
    program.blocks
      .map((block) => {
        // A part spelled out of its name brings its own `chord(plan)`, so constants are inlined
        // after the parts, not before.
        const chain = readChain(
          inlineStrudelFlowPatternVariables(block.expression, variables),
          variables
        )
        return { ...chain, branches: muteBranches(chain.branches, block.muted) }
      })
      .reduce(addChain, {
        nodes: [],
        edges: [],
        reusable,
        layoutPositions: {},
        rowTop: STRUDEL_FLOW_NODE_START_Y
      })
  const fresh = build([])
  const built = hasSameNodeKinds(fresh.nodes, existingNodes) ? build(existingNodes) : fresh
  return {
    nodes: settleReusedPositions(built.nodes, built.layoutPositions),
    edges: built.edges,
    beatsPerMinute: program.tempo.beatsPerMinute,
    beatsPerCycle: program.tempo.beatsPerCycle,
    setup: program.setup.join('\n')
  }
}

// Prefixes the statement Strudel plays with `$:`, matching it on the comment-free copy of the
// code, whose lines keep their original starts.
const labelPlayedExpression = (code: string): string => {
  const commentFree = stripLineComments(code)
  const statements = splitStatements(commentFree).filter(
    (statement) => readTempo(statement) === null
  )
  const last = statements.at(-1)
  if (
    last === undefined ||
    SETUP_PATTERN.test(last) ||
    statements.some((statement) => LABEL_PATTERN.test(statement))
  ) {
    return code
  }
  const start = commentFree.lastIndexOf(last.split('\n')[0])
  const lineIndex = commentFree.slice(0, start).split('\n').length - 1
  const column = start - (commentFree.lastIndexOf('\n', start - 1) + 1)
  const lines = code.split('\n')
  const line = lines[lineIndex]
  return [
    ...lines.slice(0, lineIndex),
    `${line.slice(0, column)}$: ${line.slice(column)}`,
    ...lines.slice(lineIndex + 1)
  ].join('\n')
}

/**
 * Appends labelled blocks to a program so they play alongside what it already plays. Strudel
 * drops an unlabelled last expression once any `$:` block exists, so that expression is
 * labelled first.
 * @param code - the program to extend
 * @param blocks - `$:` blocks to play with it
 * @returns the program followed by the blocks
 */
export const appendStrudelFlowBlocks = (code: string, blocks: string): string => {
  const existing = code.trimEnd()
  return existing.length === 0 ? blocks : `${labelPlayedExpression(existing)}\n\n${blocks}`
}
