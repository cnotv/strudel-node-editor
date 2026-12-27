import type { MachineCurve, MachineDefinition, MachineFinish } from '../machines/types'
import type { createUserSets } from './createUserSets'
import type { StrudelFlowEdge, StrudelFlowNode } from '../types'

/** A saved group of nodes with the cables between them, placed on the canvas in one step. */
export type StrudelFlowRack = {
  id: string
  name: string
  nodes: StrudelFlowNode[]
  edges: StrudelFlowEdge[]
}

/** Everything the user made and kept: their own machines and racks. */
export type UserSets = {
  machines: MachineDefinition[]
  racks: StrudelFlowRack[]
}

export type SetFileResult = { ok: true; sets: UserSets } | { ok: false; error: string }

/** One knob in the machine builder, before it becomes a control. */
export type MachineDraftKnob = {
  functionName: string
  label: string
  min: number
  max: number
  step: number
  defaultValue: number
  curve: MachineCurve
}

/** The machine builder's form state. */
export type MachineDraft = {
  /** The id of the machine being edited, or null for a new one. */
  editingId: string | null
  name: string
  finish: MachineFinish
  knobs: MachineDraftKnob[]
}

/** The user's machines and racks with the actions that change them. */
export type UserSetsStore = ReturnType<typeof createUserSets>
