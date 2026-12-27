import type { MachineDisplay, MachineSwitch } from './types'

const MAX_SWITCHES = 8
const MAX_OPTIONS = 8
const MAX_TEXT_LENGTH = 60
// Options are written inside the quotes of a call argument, so they may hold only plain characters.
const SAFE_OPTION = /^[A-Za-z][\w-]{0,19}$/

type Candidate = Record<string, unknown>

const isRecord = (value: unknown): value is Candidate =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isShortText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT_LENGTH

/**
 * Checks the options of a selector knob.
 * @param label - how the control is named in a message
 * @param options - the options field, or undefined for an ordinary knob
 * @returns every problem found
 */
export const optionProblems = (label: string, options: unknown): string[] =>
  options === undefined ||
  (Array.isArray(options) &&
    options.length >= 2 &&
    options.length <= MAX_OPTIONS &&
    options.every((option: unknown) => typeof option === 'string' && SAFE_OPTION.test(option)))
    ? []
    : [`${label}: options are 2 to ${MAX_OPTIONS} plain words`]

const switchProblem = (
  candidate: unknown,
  knownFunctionNames: ReadonlySet<string>,
  position: string
): string[] =>
  !isRecord(candidate)
    ? [`${position}: must be an object`]
    : [
        ...(isShortText(candidate.id) ? [] : [`${position}: id must be short text`]),
        ...(isShortText(candidate.label) ? [] : [`${position}: label must be short text`]),
        ...(typeof candidate.functionName === 'string' &&
        knownFunctionNames.has(candidate.functionName)
          ? []
          : [`${position}: unknown Strudel function "${String(candidate.functionName)}"`]),
        ...(typeof candidate.onValue === 'number' && Number.isFinite(candidate.onValue)
          ? []
          : [`${position}: on value must be a finite number`])
      ]

/**
 * Checks the switches of a machine.
 * @param candidate - the switches field, or undefined for a machine without any
 * @param knownFunctionNames - the Strudel functions a switch may be bound to
 * @param controlIds - the ids of the machine's knobs, which a switch id must not repeat
 * @returns every problem found
 */
export const switchListProblems = (
  candidate: unknown,
  knownFunctionNames: ReadonlySet<string>,
  controlIds: string[]
): string[] => {
  if (candidate === undefined) {
    return []
  }
  if (!Array.isArray(candidate) || candidate.length > MAX_SWITCHES) {
    return [`a machine holds at most ${MAX_SWITCHES} switches`]
  }
  const ids = candidate.flatMap((entry: unknown) =>
    isRecord(entry) && typeof entry.id === 'string' ? [entry.id] : []
  )
  return [
    ...candidate.flatMap((entry: unknown, index) =>
      switchProblem(entry, knownFunctionNames, `switch ${index + 1}`)
    ),
    ...ids
      .filter((id, index) => ids.indexOf(id) !== index || controlIds.includes(id))
      .map((id) => `switch id "${id}" repeats another control`)
  ]
}

/**
 * Checks the display of a machine.
 * @param candidate - the display field, or undefined for a machine without one
 * @param controlIds - the ids of the machine's knobs, which a display may read
 * @returns every problem found
 */
export const displayProblems = (candidate: unknown, controlIds: string[]): string[] =>
  candidate === undefined ||
  (isRecord(candidate) &&
    candidate.kind === 'envelope' &&
    [candidate.attackId, candidate.decayId, candidate.sustainId, candidate.releaseId].every(
      (id) => typeof id === 'string' && controlIds.includes(id)
    ))
    ? []
    : ['display must be an envelope that names four of the machine knobs']

/**
 * Rebuilds the switches of a machine that switchListProblems found nothing wrong with.
 * @param candidate - the switches field
 * @returns the switches, or undefined when there are none
 */
export const toSwitches = (candidate: unknown): MachineSwitch[] | undefined =>
  Array.isArray(candidate)
    ? candidate.filter(isRecord).map((entry) => ({
        id: String(entry.id),
        label: String(entry.label),
        functionName: String(entry.functionName),
        onValue: Number(entry.onValue)
      }))
    : undefined

/**
 * Rebuilds the display of a machine that displayProblems found nothing wrong with.
 * @param candidate - the display field
 * @returns the display, or undefined when there is none
 */
export const toDisplay = (candidate: unknown): MachineDisplay | undefined =>
  isRecord(candidate)
    ? {
        kind: 'envelope',
        attackId: String(candidate.attackId),
        decayId: String(candidate.decayId),
        sustainId: String(candidate.sustainId),
        releaseId: String(candidate.releaseId)
      }
    : undefined
