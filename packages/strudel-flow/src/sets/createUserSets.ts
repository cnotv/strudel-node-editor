import { ref } from 'vue'
import { STRUDEL_FLOW_USER_SETS_STORAGE_KEY } from '../config'
import { setUserMachines } from '../machines/machineRegistry'
import { validateMachineDefinition } from '../machines/validateMachine'
import { readStorage, writeStorage } from '../storage'
import { createUserMachineId, draftToMachine, findDraftProblems } from './machineDraft'
import { createRackFromSelection } from './rack'
import { readSetFile, readUserSets, writeSetFile } from './setFile'
import type { StrudelFlowEdge, StrudelFlowNode } from '../types'
import type { MachineDefinition } from '../machines/types'
import type { MachineDraft, StrudelFlowRack, UserSets } from './types'

type SaveResult = { ok: true; machineId: string } | { ok: false; errors: string[] }
type ImportResult =
  | { ok: true; machineCount: number; rackCount: number }
  | { ok: false; error: string }

const readStoredSets = (knownFunctionNames: ReadonlySet<string>): UserSets => {
  const raw = readStorage(STRUDEL_FLOW_USER_SETS_STORAGE_KEY)
  try {
    return readUserSets(raw === null ? null : JSON.parse(raw), knownFunctionNames)
  } catch {
    return { machines: [], racks: [] }
  }
}

const takeFreeId = (prefix: string, takenIds: string[]): string => {
  const pick = (index: number): string =>
    takenIds.includes(`${prefix}-${index}`) ? pick(index + 1) : `${prefix}-${index}`
  return pick(1)
}

// An imported machine keeps its id unless a different machine already has it; racks that use it
// follow the new id.
const renameImportedMachines = (
  existing: MachineDefinition[],
  imported: MachineDefinition[]
): { machines: MachineDefinition[]; idByOldId: Record<string, string> } =>
  imported.reduce<{ machines: MachineDefinition[]; idByOldId: Record<string, string> }>(
    (state, machine) => {
      const takenIds = [...existing, ...state.machines].map((taken) => taken.id)
      const newId = takenIds.includes(machine.id)
        ? createUserMachineId(machine.name, takenIds)
        : machine.id
      return {
        machines: [...state.machines, { ...machine, id: newId }],
        idByOldId: { ...state.idByOldId, [machine.id]: newId }
      }
    },
    { machines: [], idByOldId: {} }
  )

const followRenamedMachines = (
  rack: StrudelFlowRack,
  idByOldId: Record<string, string>,
  rackId: string
): StrudelFlowRack => ({
  ...rack,
  id: rackId,
  nodes: rack.nodes.map((node) =>
    node.data.kind === 'machine'
      ? {
          ...node,
          data: { ...node.data, machineId: idByOldId[node.data.machineId] ?? node.data.machineId }
        }
      : node
  )
})

/**
 * The machines and racks the user made, kept in browser storage. Machines are registered as soon
 * as they change, so nodes, the parser and the Sets panel all see them.
 * @param knownFunctionNames - the Strudel functions a machine's knob may write
 * @returns the lists and the actions that change them
 */
export const createUserSets = (knownFunctionNames: ReadonlySet<string>) => {
  const initialSets = readStoredSets(knownFunctionNames)
  const machines = ref<MachineDefinition[]>(initialSets.machines)
  const racks = ref<StrudelFlowRack[]>(initialSets.racks)
  setUserMachines(machines.value)

  const keep = (next: UserSets): void => {
    machines.value = next.machines
    racks.value = next.racks
    setUserMachines(next.machines)
    writeStorage(STRUDEL_FLOW_USER_SETS_STORAGE_KEY, JSON.stringify(next))
  }

  const saveMachine = (draft: MachineDraft): SaveResult => {
    const problems = findDraftProblems(draft)
    if (problems.length > 0) {
      return { ok: false, errors: problems }
    }
    const takenIds = machines.value.map((machine) => machine.id)
    const machineId = draft.editingId ?? createUserMachineId(draft.name, takenIds)
    const result = validateMachineDefinition(draftToMachine(draft, machineId), knownFunctionNames)
    if (!result.ok) {
      return { ok: false, errors: result.errors }
    }
    const isEdit = draft.editingId !== null
    keep({
      machines: isEdit
        ? machines.value.map((machine) => (machine.id === machineId ? result.definition : machine))
        : [...machines.value, result.definition],
      racks: racks.value
    })
    return { ok: true, machineId }
  }

  const deleteMachine = (machineId: string): void => {
    keep({
      machines: machines.value.filter((machine) => machine.id !== machineId),
      racks: racks.value
    })
  }

  const saveRack = (
    name: string,
    nodes: StrudelFlowNode[],
    edges: StrudelFlowEdge[],
    selectedNodeIds: string[]
  ): boolean => {
    const rackId = takeFreeId(
      'rack',
      racks.value.map((rack) => rack.id)
    )
    const rack = createRackFromSelection(rackId, name, nodes, edges, selectedNodeIds)
    if (rack === null || rack.name.length === 0) {
      return false
    }
    keep({ machines: machines.value, racks: [...racks.value, rack] })
    return true
  }

  const deleteRack = (rackId: string): void => {
    keep({ machines: machines.value, racks: racks.value.filter((rack) => rack.id !== rackId) })
  }

  const exportSets = (machineIds: string[], rackIds: string[]): string =>
    writeSetFile({
      machines: machines.value.filter((machine) => machineIds.includes(machine.id)),
      racks: racks.value.filter((rack) => rackIds.includes(rack.id))
    })

  const importSets = (text: string): ImportResult => {
    const result = readSetFile(text, knownFunctionNames)
    if (!result.ok) {
      return result
    }
    const renamed = renameImportedMachines(machines.value, result.sets.machines)
    const importedRacks = result.sets.racks.reduce<StrudelFlowRack[]>((all, rack) => {
      const rackId = takeFreeId(
        'rack',
        [...racks.value, ...all].map((taken) => taken.id)
      )
      return [...all, followRenamedMachines(rack, renamed.idByOldId, rackId)]
    }, [])
    keep({
      machines: [...machines.value, ...renamed.machines],
      racks: [...racks.value, ...importedRacks]
    })
    return { ok: true, machineCount: renamed.machines.length, rackCount: importedRacks.length }
  }

  return {
    machines,
    racks,
    saveMachine,
    deleteMachine,
    saveRack,
    deleteRack,
    exportSets,
    importSets
  }
}
