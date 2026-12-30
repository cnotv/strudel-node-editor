import { isStrudelFlowInstrument } from './nodeDefaults'
import { isStrudelFlowDataMuted, toggleStrudelFlowMute } from './muteSolo'
import type { StrudelFlowAlignment, StrudelFlowNode } from './types'

const isSelectedInstrument = (node: StrudelFlowNode, nodeIds: string[]): boolean =>
  nodeIds.includes(node.id) && isStrudelFlowInstrument(node.data)

/**
 * Whether the group action should silence the selection: true while any selected instrument still
 * sounds, so a mixed selection is muted first and a second press unmutes it.
 * @param nodes - every node in the patch
 * @param nodeIds - the selected nodes
 * @returns true when pressing the button would mute, false when it would unmute
 */
export const willMuteSelection = (nodes: StrudelFlowNode[], nodeIds: string[]): boolean =>
  nodes.some((node) => isSelectedInstrument(node, nodeIds) && !isStrudelFlowDataMuted(node.data))

/**
 * Whether any selected node is an instrument, which is all a mute can act on.
 * @param nodes - every node in the patch
 * @param nodeIds - the selected nodes
 * @returns true when the selection holds an instrument
 */
export const hasSelectedInstrument = (nodes: StrudelFlowNode[], nodeIds: string[]): boolean =>
  nodes.some((node) => isSelectedInstrument(node, nodeIds))

/**
 * Mutes every selected instrument, or unmutes them when all are already muted.
 * @param nodes - every node in the patch
 * @param nodeIds - the selected nodes
 * @returns the nodes, with the selected instruments muted or unmuted together
 */
export const muteSelection = (nodes: StrudelFlowNode[], nodeIds: string[]): StrudelFlowNode[] => {
  const shouldMute = willMuteSelection(nodes, nodeIds)
  return nodes.map((node) =>
    isSelectedInstrument(node, nodeIds) && isStrudelFlowDataMuted(node.data) !== shouldMute
      ? { ...node, data: toggleStrudelFlowMute(node.data) }
      : node
  )
}

/**
 * Lines the selected nodes up along the left or top edge of the selection.
 * @param nodes - every node in the patch
 * @param nodeIds - the selected nodes
 * @param alignment - the edge to line up along
 * @returns the nodes, with the selected ones moved onto a shared x or y
 */
export const alignSelection = (
  nodes: StrudelFlowNode[],
  nodeIds: string[],
  alignment: StrudelFlowAlignment
): StrudelFlowNode[] => {
  const axis = alignment === 'left' ? 'x' : 'y'
  const edge = Math.min(
    ...nodes.filter(({ id }) => nodeIds.includes(id)).map(({ position }) => position[axis])
  )
  return nodes.map((node) =>
    nodeIds.includes(node.id) ? { ...node, position: { ...node.position, [axis]: edge } } : node
  )
}
