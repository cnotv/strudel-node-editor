import { isStoredRecord, readStoredNumber } from '../readStoredValue'
import { isMachineExtraKey } from './extraKnobs'
import { findMachine, findMachineOrNull } from './findMachine'
import { machineStepKey, readMachineRowSteps } from './machineSteps'
import type { StrudelFlowMachineData } from '../types'
import type { MachineDefinition, MachineValues } from './types'

// Node kinds that existed before their machines did; each machine kept its control ids.
const LEGACY_MACHINE_KINDS = ['filter', 'delay', 'space', 'gain', 'level', 'envelope']

const readStepValues = (
  definition: MachineDefinition,
  storedValues: MachineValues
): MachineValues =>
  definition.sequencer === undefined
    ? {}
    : Object.fromEntries(
        definition.sequencer.rows.flatMap((row) =>
          readMachineRowSteps(row, definition.sequencer?.stepCount ?? 0, storedValues).map(
            (state, stepIndex) => [machineStepKey(row.id, stepIndex), state]
          )
        )
      )

const readNumberValues = (stored: unknown): MachineValues =>
  Object.fromEntries(
    Object.entries(isStoredRecord(stored) ? stored : {}).flatMap(([key, value]) =>
      typeof value === 'number' && Number.isFinite(value) ? [[key, value]] : []
    )
  )

const readControlValues = (definition: MachineDefinition, stored: unknown): MachineValues => {
  const storedValues = isStoredRecord(stored) ? stored : {}
  const storedNumbers = readNumberValues(stored)
  return {
    ...Object.fromEntries(
      definition.sections
        .flatMap((section) => section.controls)
        .map((control) => [
          control.id,
          readStoredNumber(storedValues[control.id], control.defaultValue, control.min, control.max)
        ])
    ),
    ...Object.fromEntries(
      (definition.switches ?? []).map((machineSwitch) => [
        machineSwitch.id,
        storedNumbers[machineSwitch.id] === 1 ? 1 : 0
      ])
    ),
    ...readStepValues(definition, storedNumbers),
    ...Object.fromEntries(Object.entries(storedNumbers).filter(([key]) => isMachineExtraKey(key)))
  }
}

/**
 * A fresh node for a built-in machine, every knob on its default.
 * @param machineId - the machine's id
 * @returns node data for the canvas
 * @throws {Error} when no built-in machine has the id
 */
export const createStrudelFlowMachineData = (machineId: string): StrudelFlowMachineData => {
  const definition = findMachine(machineId)
  return { kind: 'machine', machineId, values: readControlValues(definition, {}) }
}

/**
 * Reads a stored machine node, repairing values that are missing or out of range.
 * @param raw - the stored node settings, unvalidated
 * @returns the node data, or null when it names no machine. A machine this editor no longer
 * has, such as a deleted user machine, keeps its node and numbers so the patch is not lost.
 */
export const readStrudelFlowMachineData = (raw: unknown): StrudelFlowMachineData | null => {
  const stored = isStoredRecord(raw) ? raw : {}
  if (typeof stored.machineId !== 'string' || stored.machineId.length === 0) {
    return null
  }
  const definition = findMachineOrNull(stored.machineId)
  return definition === null
    ? { kind: 'machine', machineId: stored.machineId, values: readNumberValues(stored.values) }
    : {
        kind: 'machine',
        machineId: definition.id,
        values: readControlValues(definition, stored.values),
        ...(definition.sequencer !== undefined && stored.muted === true ? { muted: true } : {})
      }
}

/**
 * Turns a node stored before its kind became a machine into a machine node, so a saved patch
 * keeps its knob positions.
 * @param raw - one stored node's settings
 * @returns machine settings for a stored Filter, Delay, Space, Gain, Level or Envelope, and
 * anything else untouched
 */
export const migrateLegacyMachineNode = (raw: Record<string, unknown>): Record<string, unknown> => {
  const legacyMachineId = LEGACY_MACHINE_KINDS.find((machineId) => machineId === raw.kind)
  if (legacyMachineId === undefined) {
    return raw
  }
  const controlIds = findMachine(legacyMachineId).sections.flatMap((section) =>
    section.controls.map((control) => control.id)
  )
  return {
    kind: 'machine',
    machineId: legacyMachineId,
    values: Object.fromEntries(controlIds.map((controlId) => [controlId, raw[controlId]]))
  }
}
