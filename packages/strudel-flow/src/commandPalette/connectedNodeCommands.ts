import { createStrudelFlowMachineData } from '../machines/machineNodeData'
import { createStrudelFlowNodeData, isStrudelFlowInstrument } from '../nodeDefaults'
import { buildAddNodeCommands } from './addNodeCommands'
import type { StrudelFlowNodeData, StrudelFlowNodeDefinition, StrudelFlowNodeKind } from '../types'
import type { PaletteCommand } from './types'

export const CONNECT_NODE_GROUP = 'Add and connect'
export const INSERT_NODE_GROUP = 'Insert into cable'

/** The text the palette opens with after a cable's insert button is pressed. */
export const INSERT_NODE_QUERY = 'insert into cable '

/** The text the palette opens with after a cable is dropped, to list only what can take it. */
export const CONNECT_NODE_QUERY = 'add and connect '

// An instrument starts a pattern and has no input, so a cable can never end in one.
const takesInput = (definition: StrudelFlowNodeDefinition): boolean =>
  !isStrudelFlowInstrument(
    definition.machineId === undefined
      ? createStrudelFlowNodeData(definition.kind)
      : createStrudelFlowMachineData(definition.machineId)
  )

const buildInputNodeCommands = (
  definitions: StrudelFlowNodeDefinition[],
  group: string,
  idPrefix: string,
  place: (kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData) => void
): PaletteCommand[] =>
  buildAddNodeCommands(definitions.filter(takesInput), place).map((command) => ({
    ...command,
    id: `${idPrefix}-${command.id}`,
    group
  }))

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
  buildInputNodeCommands(definitions, CONNECT_NODE_GROUP, 'connect', (kind, data) =>
    addAndConnect(sourceNodeId, kind, data)
  )

/**
 * Palette commands for the nodes that can sit in the middle of a cable: each cuts the cable and
 * puts the node between its two ends.
 * @param definitions - every node the canvas offers
 * @param edgeId - the cable to cut
 * @param insertNode - cuts the cable and places the node in it
 * @returns commands for every definition that has an input
 */
export const buildInsertedNodeCommands = (
  definitions: StrudelFlowNodeDefinition[],
  edgeId: string,
  insertNode: (edgeId: string, kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData) => void
): PaletteCommand[] =>
  buildInputNodeCommands(definitions, INSERT_NODE_GROUP, 'insert', (kind, data) =>
    insertNode(edgeId, kind, data)
  )
