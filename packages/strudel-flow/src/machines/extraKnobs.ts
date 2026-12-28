import { STRUDEL_FLOW_EXTRA_KNOBS } from '../config'
import type { MachineValues } from './types'

const EXTRA_KEY_PREFIX = 'extra.'

export type MachineExtra = { name: string; value: number }

/**
 * Whether a stored value key is an extra knob the editor knows how to write.
 * @param key - a key of a machine's values
 * @returns true for `extra.` followed by a call in the extra knob list
 */
export const isMachineExtraKey = (key: string): boolean =>
  key.startsWith(EXTRA_KEY_PREFIX) && key.slice(EXTRA_KEY_PREFIX.length) in STRUDEL_FLOW_EXTRA_KNOBS

/**
 * Reads the knobs a machine was given beyond its own.
 * @param values - the machine's values
 * @returns one entry per extra, in the order they were added
 */
export const readMachineExtras = (values: MachineValues): MachineExtra[] =>
  Object.entries(values)
    .filter(([key]) => isMachineExtraKey(key))
    .map(([key, value]) => ({ name: key.slice(EXTRA_KEY_PREFIX.length), value }))

/**
 * The key an extra knob is stored under.
 * @param name - the Strudel function the knob writes
 * @returns the key in the machine's values
 */
export const machineExtraKey = (name: string): string => `${EXTRA_KEY_PREFIX}${name}`

/**
 * Adds an extra knob on its default.
 * @param values - the machine's values
 * @param name - the Strudel function the new knob writes
 * @returns new values holding the knob
 */
export const addMachineExtra = (values: MachineValues, name: string): MachineValues => ({
  ...values,
  [machineExtraKey(name)]: STRUDEL_FLOW_EXTRA_KNOBS[name]?.defaultValue ?? 0
})

/**
 * Removes an extra knob.
 * @param values - the machine's values
 * @param name - the knob to take off
 * @returns new values without it
 */
export const removeMachineExtra = (values: MachineValues, name: string): MachineValues =>
  Object.fromEntries(Object.entries(values).filter(([key]) => key !== machineExtraKey(name)))

/**
 * Lists the extra knobs a machine can still be given.
 * @param values - the machine's values
 * @returns each knob it lacks, with the name it writes and the label on its panel
 */
export const listMachineExtraChoices = (values: MachineValues): { name: string; label: string }[] =>
  Object.entries(STRUDEL_FLOW_EXTRA_KNOBS)
    .filter(([name]) => !(machineExtraKey(name) in values))
    .map(([name, knob]) => ({ name, label: knob.label }))
