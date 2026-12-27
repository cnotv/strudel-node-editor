import { BUILT_IN_MACHINES } from './builtInMachines'
import type { MachineDefinition } from './types'

/**
 * A machine that ships with the editor.
 * @param machineId - the machine's id
 * @returns the definition
 * @throws {Error} when no built-in machine has the id, which is a mistake in the caller
 */
export const findBuiltInMachine = (machineId: string): MachineDefinition => {
  const machine = BUILT_IN_MACHINES.find((candidate) => candidate.id === machineId)
  if (machine === undefined) {
    throw new Error(`No built-in machine "${machineId}"`)
  }
  return machine
}
