import { BUILT_IN_MACHINES } from './builtInMachines'
import type { MachineDefinition } from './types'

/**
 * A machine that ships with the editor, when there is one.
 * @param machineId - the machine's id
 * @returns the definition, or null for an id no built-in machine has
 */
export const findBuiltInMachineOrNull = (machineId: string): MachineDefinition | null =>
  BUILT_IN_MACHINES.find((candidate) => candidate.id === machineId) ?? null

/**
 * A machine that ships with the editor.
 * @param machineId - the machine's id
 * @returns the definition
 * @throws {Error} when no built-in machine has the id, which is a mistake in the caller
 */
export const findBuiltInMachine = (machineId: string): MachineDefinition => {
  const machine = findBuiltInMachineOrNull(machineId)
  if (machine === null) {
    throw new Error(`No built-in machine "${machineId}"`)
  }
  return machine
}
