import { createStrudelFlowMachineData } from '../machines/machineNodeData'
import type { StrudelFlowNodeData, StrudelFlowNodeDefinition, StrudelFlowNodeKind } from '../types'
import type { PaletteCommand } from './types'

export const ADD_NODE_GROUP = 'Add node'

/** The text the palette opens with to list only the nodes that can be added. */
export const ADD_NODE_QUERY = 'add node '

/**
 * One palette command for each node the canvas can add, found by name, category or description.
 * @param definitions - every node the canvas offers, machines included
 * @param addNode - places a node of the given kind, with its starting data when it has any
 * @returns commands in the order the definitions list them
 */
export const buildAddNodeCommands = (
  definitions: StrudelFlowNodeDefinition[],
  addNode: (kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData) => void
): PaletteCommand[] =>
  definitions.map((definition) => ({
    id: `add:${definition.machineId ?? definition.kind}`,
    title: definition.title,
    detail: definition.category,
    group: ADD_NODE_GROUP,
    keywords: [definition.description],
    run: () =>
      addNode(
        definition.kind,
        definition.machineId === undefined
          ? undefined
          : createStrudelFlowMachineData(definition.machineId)
      )
  }))
