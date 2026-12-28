import { STRUDEL_FLOW_STEP_COUNT } from './config'

const STEPS_PATTERN = /^"\s*([x~](?:\s+[x~])*)\s*"$/

/**
 * Reads a plain struct pattern, hits as `x` and rests as `~`, into one switch per step.
 * @param argument - the call's argument as written
 * @returns the switches, or null for anything richer, such as `"x(3,8)"` or a named constant
 */
export const readStrudelFlowStructSteps = (argument: string): boolean[] | null => {
  const steps = STEPS_PATTERN.exec(argument.trim())?.[1].split(/\s+/)
  return steps === undefined || steps.length > STRUDEL_FLOW_STEP_COUNT
    ? null
    : steps.map((step) => step === 'x')
}

/**
 * Writes switches back as a struct argument.
 * @param steps - one switch per step, on for a hit
 * @returns the argument, such as `"x ~ x x"`
 */
export const writeStrudelFlowStructSteps = (steps: boolean[]): string =>
  `"${steps.map((step) => (step ? 'x' : '~')).join(' ')}"`

const REPEAT_PATTERN = /^"\s*\[\s*([x~](?:\s+[x~])*)\s*]\*(\d+)\s*"$/

/**
 * Reads a struct pattern that is one group of hits and rests, repeated, such as `"[~ x x x]*4"`.
 * @param argument - the call's argument as written
 * @returns the group's switches and how many times it repeats (1 for a plain run), or null for
 * anything richer
 */
export const readStrudelFlowStructRepeat = (
  argument: string
): { steps: boolean[]; repeat: number } | null => {
  const repeated = REPEAT_PATTERN.exec(argument.trim())
  const steps = repeated?.[1].split(/\s+/).map((step) => step === 'x')
  if (repeated !== null && steps !== undefined && steps.length <= STRUDEL_FLOW_STEP_COUNT) {
    return { steps, repeat: Number(repeated[2]) }
  }
  const plain = readStrudelFlowStructSteps(argument)
  return plain === null ? null : { steps: plain, repeat: 1 }
}

/**
 * Writes a group of switches and its repeat count back as a struct argument.
 * @param steps - one switch per step of the group
 * @param repeat - how many times the group plays in the cycle
 * @returns the argument, such as `"[~ x x x]*4"`, or the plain run for one repeat
 */
export const writeStrudelFlowStructRepeat = (steps: boolean[], repeat: number): string =>
  repeat > 1
    ? `"[${steps.map((step) => (step ? 'x' : '~')).join(' ')}]*${repeat}"`
    : writeStrudelFlowStructSteps(steps)
