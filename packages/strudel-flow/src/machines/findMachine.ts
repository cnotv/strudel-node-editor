import { BUILT_IN_MACHINES } from './builtInMachines'
import { getUserMachines } from './machineRegistry'
import type { MachineDefinition } from './types'

/**
 * Every machine a node can be, built in ones first.
 * @returns the built in machines followed by the user's
 */
export const listMachines = (): MachineDefinition[] => [...BUILT_IN_MACHINES, ...getUserMachines()]

/**
 * A machine, built in or made by the user, when there is one.
 * @param machineId - the machine's id
 * @returns the definition, or null for an id no machine has
 */
export const findMachineOrNull = (machineId: string): MachineDefinition | null =>
  listMachines().find((candidate) => candidate.id === machineId) ?? null

/**
 * A machine, built in or made by the user.
 * @param machineId - the machine's id
 * @returns the definition
 * @throws {Error} when no machine has the id, which is a mistake in the caller
 */
export const findMachine = (machineId: string): MachineDefinition => {
  const machine = findMachineOrNull(machineId)
  if (machine === null) {
    throw new Error(`No machine "${machineId}"`)
  }
  return machine
}
