import { getStrudelFlowNodeDefinition } from '../nodeDefinitions'
import { readStrudelFlowNodeTitle } from '../nodeLabel'
import type { StrudelFlowNode, StrudelFlowPartPanelNode } from '../types'
import type { PaletteCommand } from './types'

type CanvasNode = StrudelFlowNode | StrudelFlowPartPanelNode

const NODES_GROUP = 'Nodes'
const PART_DETAIL = 'Part'
const FUNCTION_DETAIL = 'Function'

const isPartPanel = (node: CanvasNode): node is StrudelFlowPartPanelNode =>
  node.data.kind === 'partPanel'

const describeNode = (node: CanvasNode): { title: string; detail?: string } => {
  if (isPartPanel(node)) {
    return { title: node.data.group.name, detail: PART_DETAIL }
  }
  if (node.data.kind === 'function') {
    return { title: node.data.name, detail: FUNCTION_DETAIL }
  }
  const { title } = getStrudelFlowNodeDefinition(node.data)
  return { title: readStrudelFlowNodeTitle(node.data, title) }
}

/**
 * One palette command for each node on the canvas, so the palette can jump to it.
 * @param nodes - the nodes the canvas draws, part panels included
 * @param focusNode - frames and selects a node by id
 * @returns commands in canvas order
 */
export const buildNodeJumpCommands = (
  nodes: CanvasNode[],
  focusNode: (nodeId: string) => void
): PaletteCommand[] =>
  nodes.map((node) => {
    const { title, detail } = describeNode(node)
    return {
      id: `node:${node.id}`,
      title,
      detail,
      group: NODES_GROUP,
      run: () => focusNode(node.id)
    }
  })
