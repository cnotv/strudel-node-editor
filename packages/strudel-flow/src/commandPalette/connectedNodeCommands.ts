import { createStrudelFlowMachineData } from '../machines/machineNodeData'
import { createStrudelFlowNodeData, isStrudelFlowInstrument } from '../nodeDefaults'
import { buildAddNodeCommands } from './addNodeCommands'
import type { StrudelFlowNodeData, StrudelFlowNodeDefinition, StrudelFlowNodeKind } from '../types'
import type { PaletteCommand } from './types'

export const CONNECT_NODE_GROUP = 'Add and connect'

/** The text the palette opens with after a cable is dropped, to list only what can take it. */
export const CONNECT_NODE_QUERY = 'add and connect '

// An instrument starts a pattern and has no input, so a cable can never end in one.
const takesInput = (definition: StrudelFlowNodeDefinition): boolean =>
  !isStrudelFlowInstrument(
    definition.machineId === undefined
      ? createStrudelFlowNodeData(definition.kind)
      : createStrudelFlowMachineData(definition.machineId)
  )

/**
 * Palette commands for the nodes a dropped cable can end in: each adds the node and connects the
 * cable's source to it.
 * @param definitions - every node the canvas offers
 * @param sourceNodeId - the node the cable was dragged from
 * @param addAndConnect - places the node and connects the source to it
 * @returns commands for every definition that has an input
 */
export const buildConnectedNodeCommands = (
  definitions: StrudelFlowNodeDefinition[],
  sourceNodeId: string,
  addAndConnect: (
    sourceNodeId: string,
    kind: StrudelFlowNodeKind,
    data?: StrudelFlowNodeData
  ) => void
): PaletteCommand[] =>
  buildAddNodeCommands(definitions.filter(takesInput), (kind, data) =>
    addAndConnect(sourceNodeId, kind, data)
  ).map((command) => ({
    ...command,
    id: `connect-${command.id}`,
    group: CONNECT_NODE_GROUP
  }))
