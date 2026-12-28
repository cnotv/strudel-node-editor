import type {
  StrudelFlowMeasuredNode,
  StrudelFlowPartGroup,
  StrudelFlowPartPanelNode
} from './types'

export const PART_PANEL_PADDING = 24
export const PART_PANEL_HEADER = 72
const BEHIND_NODES = -1

const toPanel = (
  group: StrudelFlowPartGroup,
  members: StrudelFlowMeasuredNode[]
): StrudelFlowPartPanelNode => {
  const left = Math.min(...members.map((member) => member.position.x)) - PART_PANEL_PADDING
  const top = Math.min(...members.map((member) => member.position.y)) - PART_PANEL_HEADER
  const right =
    Math.max(...members.map((member) => member.position.x + member.dimensions.width)) +
    PART_PANEL_PADDING
  const bottom =
    Math.max(...members.map((member) => member.position.y + member.dimensions.height)) +
    PART_PANEL_PADDING
  const width = right - left
  const height = bottom - top
  return {
    id: `panel-${group.id}`,
    type: 'partPanel',
    position: { x: left, y: top },
    selectable: false,
    draggable: false,
    connectable: false,
    focusable: false,
    zIndex: BEHIND_NODES,
    style: { width: `${width}px`, height: `${height}px` },
    data: { kind: 'partPanel', name: group.name, width, height }
  }
}

/**
 * Plans the panel behind each part that is more than one node, around the nodes as measured.
 * A part of one node is left out because that node is already drawn as an instrument, and so is
 * a part whose nodes Vue Flow has not all sized yet.
 * @param groups - the parts of the arrangements
 * @param measured - the nodes on the canvas with their measured sizes
 * @returns the panels to draw behind the nodes
 */
export const planStrudelFlowPartPanels = (
  groups: StrudelFlowPartGroup[],
  measured: StrudelFlowMeasuredNode[]
): StrudelFlowPartPanelNode[] =>
  groups.flatMap((group) => {
    const members = measured.filter((node) => group.memberIds.includes(node.id))
    return group.memberIds.length > 1 && members.length === group.memberIds.length
      ? [toPanel(group, members)]
      : []
  })
