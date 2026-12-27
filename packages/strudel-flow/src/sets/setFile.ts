import { isStoredRecord } from '../readStoredValue'
import { parseStrudelFlowPatch } from '../patchStorage'
import { validateMachineDefinition } from '../machines/validateMachine'
import type { MachineDefinition } from '../machines/types'
import type { SetFileResult, StrudelFlowRack, UserSets } from './types'

const SET_FILE_FORMAT = 'strudel-sets'
const SET_FILE_VERSION = 1
const MAX_SET_FILE_CHARACTERS = 300_000
const MAX_MACHINES = 50
const MAX_RACKS = 50
const MAX_NAME_LENGTH = 60

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

// Nodes that compile their text straight into code. A file from someone else may not carry them.
const RAW_CODE_KINDS = ['code', 'mask', 'struct', 'effect', 'function', 'arrange', 'slow']

const isRackFreeOfRawCode = (rack: StrudelFlowRack): boolean =>
  rack.nodes.every((node) => !RAW_CODE_KINDS.includes(node.data.kind))

const readMachines = (
  value: unknown,
  knownFunctionNames: ReadonlySet<string>
): MachineDefinition[] =>
  (Array.isArray(value) ? value.slice(0, MAX_MACHINES) : []).flatMap((candidate: unknown) => {
    const result = validateMachineDefinition(candidate, knownFunctionNames)
    return result.ok ? [result.definition] : []
  })

// A rack is read back through the patch reader, so its nodes and cables pass the same checks as
// a saved patch: kinds, ranges and connection rules.
const readRack = (candidate: unknown): StrudelFlowRack[] => {
  if (!isStoredRecord(candidate) || typeof candidate.id !== 'string') {
    return []
  }
  const name = typeof candidate.name === 'string' ? candidate.name.trim() : ''
  const patch = parseStrudelFlowPatch(
    JSON.stringify({ nodes: candidate.nodes, edges: candidate.edges })
  )
  return name.length === 0 ||
    name.length > MAX_NAME_LENGTH ||
    patch === null ||
    patch.nodes.length === 0
    ? []
    : [{ id: candidate.id, name, nodes: patch.nodes, edges: patch.edges }]
}

/**
 * Reads the sets stored in the browser or in a set file. Anything that does not pass is left
 * out rather than repaired, so a hand-edited file can never smuggle in a control that writes
 * code.
 * @param value - parsed JSON with machines and racks lists
 * @param knownFunctionNames - the Strudel functions a control may be bound to
 * @returns the machines and racks that passed
 */
export const readUserSets = (value: unknown, knownFunctionNames: ReadonlySet<string>): UserSets => {
  const record = isStoredRecord(value) ? value : {}
  return {
    machines: readMachines(record.machines, knownFunctionNames),
    racks: (Array.isArray(record.racks) ? record.racks.slice(0, MAX_RACKS) : []).flatMap(readRack)
  }
}

/**
 * Writes sets as one JSON file the user can keep or send.
 * @param sets - the machines and racks to share
 * @returns the file's text
 */
export const writeSetFile = (sets: UserSets): string =>
  JSON.stringify({ format: SET_FILE_FORMAT, version: SET_FILE_VERSION, ...sets }, null, 2)

/**
 * Reads a set file the user picked. It is untrusted: size is limited, the format is checked and
 * every machine and rack goes through the same validation as stored sets, and a rack with a
 * node that writes raw text into code is left out.
 * @param text - the file's text
 * @param knownFunctionNames - the Strudel functions a control may be bound to
 * @returns the sets in the file, or a message saying why it was refused
 */
export const readSetFile = (
  text: string,
  knownFunctionNames: ReadonlySet<string>
): SetFileResult => {
  if (text.length > MAX_SET_FILE_CHARACTERS) {
    return { ok: false, error: 'This file is too large to be a set.' }
  }
  const parsed = parseJson(text)
  if (!isStoredRecord(parsed) || parsed.format !== SET_FILE_FORMAT) {
    return { ok: false, error: 'This is not a Strudel set file.' }
  }
  const stored = readUserSets(parsed, knownFunctionNames)
  const sets = { ...stored, racks: stored.racks.filter(isRackFreeOfRawCode) }
  return sets.machines.length + sets.racks.length === 0
    ? { ok: false, error: 'This file holds no machine or rack that can be used.' }
    : { ok: true, sets }
}
