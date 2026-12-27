import type { MachineSequencerRow, MachineValues } from './types'

/**
 * The key a step is stored under in a machine's values.
 * @param rowId - the sequencer row's id
 * @param stepIndex - the step's position, from 0
 * @returns the key, such as kick.4
 */
export const machineStepKey = (rowId: string, stepIndex: number): string => `${rowId}.${stepIndex}`

/**
 * Reads a row's steps from a machine's values, repairing any that are missing or out of range.
 * @param row - the sequencer row
 * @param stepCount - how many steps the sequencer has
 * @param values - the machine's values
 * @returns one whole number per step, from 0 to the row's token count
 */
export const readMachineRowSteps = (
  row: MachineSequencerRow,
  stepCount: number,
  values: MachineValues
): number[] =>
  Array.from({ length: stepCount }, (_unused, stepIndex) => {
    const stored = values[machineStepKey(row.id, stepIndex)]
    const fallback = row.defaultSteps[stepIndex] ?? 0
    return typeof stored === 'number' && Number.isInteger(stored)
      ? Math.min(row.tokens.length, Math.max(0, stored))
      : fallback
  })

/**
 * The next state of a step when it is pressed: off, then each token in turn, then off again.
 * @param row - the sequencer row
 * @param currentState - the step's state now
 * @returns the state to store
 */
export const nextMachineStepState = (row: MachineSequencerRow, currentState: number): number =>
  (currentState + 1) % (row.tokens.length + 1)
