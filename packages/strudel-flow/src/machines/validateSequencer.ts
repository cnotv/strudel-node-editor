import type { MachineSequencer, MachineSequencerRow } from './types'

const MAX_STEP_COUNT = 32
const MAX_ROWS = 8
const MAX_TOKENS = 4
const MAX_TEXT_LENGTH = 60
// A token is written inside the quotes of a mini-notation string, so it may hold only characters
// that cannot end the string or change how it is read.
const SAFE_TOKEN = /^[A-Za-z][\d#A-Za-z]{0,11}$/

type Candidate = Record<string, unknown>

const isRecord = (value: unknown): value is Candidate =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isSafeToken = (value: unknown): value is string =>
  typeof value === 'string' && SAFE_TOKEN.test(value)

const isShortText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT_LENGTH

const tokenProblems = (label: string, tokens: unknown): string[] =>
  Array.isArray(tokens) && tokens.length > 0 && tokens.length <= MAX_TOKENS
    ? tokens.filter((token: unknown) => !isSafeToken(token)).map(() => `${label}: unsafe token`)
    : [`${label}: holds 1 to ${MAX_TOKENS} tokens`]

const stepProblems = (label: string, steps: unknown, stepCount: number, tokenCount: number) =>
  Array.isArray(steps) &&
  steps.length <= stepCount &&
  steps.every(
    (step: unknown) =>
      typeof step === 'number' && Number.isInteger(step) && step >= 0 && step <= tokenCount
  )
    ? []
    : [
        `${label}: default steps must be whole numbers from 0 to ${tokenCount}, at most ${stepCount}`
      ]

const rowProblems = (
  candidate: unknown,
  stepCount: number,
  knownFunctionNames: ReadonlySet<string>,
  position: string
): string[] => {
  if (!isRecord(candidate)) {
    return [`${position}: must be an object`]
  }
  const tokenCount = Array.isArray(candidate.tokens) ? candidate.tokens.length : 0
  return [
    ...(isShortText(candidate.id) ? [] : [`${position}: id must be short text`]),
    ...(isShortText(candidate.label) ? [] : [`${position}: label must be short text`]),
    ...(typeof candidate.functionName === 'string' && knownFunctionNames.has(candidate.functionName)
      ? []
      : [`${position}: unknown Strudel function "${String(candidate.functionName)}"`]),
    ...(candidate.sound === undefined || isSafeToken(candidate.sound)
      ? []
      : [`${position}: sound must be a plain name`]),
    ...tokenProblems(position, candidate.tokens),
    ...stepProblems(position, candidate.defaultSteps, stepCount, tokenCount)
  ]
}

/**
 * Checks the sequencer of a machine read from a set file.
 * @param candidate - the sequencer field, or undefined for a machine without one
 * @param knownFunctionNames - the Strudel functions a row may write into
 * @returns every problem found; none for a missing sequencer
 */
export const sequencerProblems = (
  candidate: unknown,
  knownFunctionNames: ReadonlySet<string>
): string[] => {
  if (candidate === undefined) {
    return []
  }
  if (!isRecord(candidate) || !Array.isArray(candidate.rows)) {
    return ['sequencer needs a step count and a list of rows']
  }
  const stepCount = candidate.stepCount
  if (typeof stepCount !== 'number' || !Number.isInteger(stepCount)) {
    return ['sequencer step count must be a whole number']
  }
  const rows: unknown[] = candidate.rows
  return [
    ...(stepCount > 0 && stepCount <= MAX_STEP_COUNT
      ? []
      : [`sequencer holds 1 to ${MAX_STEP_COUNT} steps`]),
    ...(rows.length > 0 && rows.length <= MAX_ROWS
      ? []
      : [`sequencer holds 1 to ${MAX_ROWS} rows`]),
    ...rows.flatMap((row, index) =>
      rowProblems(row, stepCount, knownFunctionNames, `row ${index + 1}`)
    )
  ]
}

const toRow = (candidate: Candidate): MachineSequencerRow => ({
  id: String(candidate.id),
  label: String(candidate.label),
  functionName: String(candidate.functionName),
  tokens: Array.isArray(candidate.tokens) ? candidate.tokens.map(String) : [],
  ...(typeof candidate.sound === 'string' ? { sound: candidate.sound } : {}),
  defaultSteps: Array.isArray(candidate.defaultSteps) ? candidate.defaultSteps.map(Number) : []
})

/**
 * Rebuilds a sequencer that sequencerProblems found nothing wrong with, from its checked fields.
 * @param candidate - the sequencer field
 * @returns the sequencer, or undefined when there is none
 */
export const toSequencer = (candidate: unknown): MachineSequencer | undefined =>
  isRecord(candidate) && Array.isArray(candidate.rows)
    ? { stepCount: Number(candidate.stepCount), rows: candidate.rows.filter(isRecord).map(toRow) }
    : undefined
