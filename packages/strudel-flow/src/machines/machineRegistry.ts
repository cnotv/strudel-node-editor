import { shallowRef } from 'vue'
import type { MachineDefinition } from './types'

const userMachineList = shallowRef<MachineDefinition[]>([])

/**
 * The machines the user made, as a reactive list so a faceplate redraws when one is edited.
 * @returns the user's machines, in the order they were saved
 */
export const getUserMachines = (): MachineDefinition[] => userMachineList.value

/**
 * Replaces the user's machines, such as after loading them from storage or saving an edit.
 * @param machines - every machine the user has made
 */
export const setUserMachines = (machines: MachineDefinition[]): void => {
  userMachineList.value = machines
}
