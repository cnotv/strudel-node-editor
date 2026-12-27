import type {
  StrudelFlowPartGroupNode,
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowPartGroup
} from './types'

const PART_GROUP_TYPE = 'partGroup'
const OPEN_HEADER_RISE = 64
const CARD_PITCH = 96
const CARD_DISTANCE_FROM_ARRANGE = 480

const groupOf = (
  groups: StrudelFlowPartGroup[],
  nodeId: string
): StrudelFlowPartGroup | undefined => groups.find((group) => group.memberIds.includes(nodeId))

const topLeftOf = (members: StrudelFlowNode[]): { x: number; y: number } => ({
  x: Math.min(...members.map((member) => member.position.x)),
  y: Math.min(...members.map((member) => member.position.y))
})

// Folded cards stack in lane order beside the Arrange node, so folding a song leaves a short
// column instead of the gaps its tall chains used to take.
const toGroupNode = (
  group: StrudelFlowPartGroup,
  members: StrudelFlowNode[],
  isOpen: boolean,
  laneIndex: number,
  arrange: StrudelFlowNode | undefined
): StrudelFlowPartGroupNode => {
  const corner = topLeftOf(members)
  const position =
    isOpen || arrange === undefined
      ? { x: corner.x, y: isOpen ? corner.y - OPEN_HEADER_RISE : corner.y }
      : {
          x: arrange.position.x - CARD_DISTANCE_FROM_ARRANGE,
          y: arrange.position.y + laneIndex * CARD_PITCH
        }
  return {
    id: group.id,
    type: PART_GROUP_TYPE,
    position,
    // Vue Flow turns pointer events off for a node that can be neither selected nor dragged,
    // which would leave the Open button dead.
    selectable: true,
    draggable: false,
    data: { kind: 'partGroup', group, isOpen }
  }
}

const rewireEdge = (
  edge: StrudelFlowEdge,
  groups: StrudelFlowPartGroup[],
  foldedIds: string[]
): StrudelFlowEdge | null => {
  const sourceGroup = groupOf(groups, edge.source)
  const targetGroup = groupOf(groups, edge.target)
  const source = sourceGroup && foldedIds.includes(sourceGroup.id) ? sourceGroup.id : edge.source
  const target = targetGroup && foldedIds.includes(targetGroup.id) ? targetGroup.id : edge.target
  return source === target ? null : { ...edge, source, target }
}

const dropDuplicateEdges = (edges: StrudelFlowEdge[]): StrudelFlowEdge[] =>
  edges.filter(
    (edge, index) =>
      edges.findIndex((other) => other.source === edge.source && other.target === edge.target) ===
      index
  )

/**
 * Folds each part into one card for display, leaving the patch itself untouched: the nodes of
 * a folded part are to be hidden and its cables run to the card, while an open part keeps its
 * nodes and gains a header.
 * @param nodes - every node of the patch
 * @param edges - every cable of the patch
 * @param groups - the parts that can be folded
 * @param openGroupIds - the groups shown with all their nodes
 * @returns the cards to draw, the nodes to hide and the cables to draw
 */
export const foldStrudelFlowPartGroups = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  groups: StrudelFlowPartGroup[],
  openGroupIds: string[]
): { cards: StrudelFlowPartGroupNode[]; hiddenNodeIds: string[]; edges: StrudelFlowEdge[] } => {
  const foldedIds = groups
    .filter((group) => !openGroupIds.includes(group.id))
    .map((group) => group.id)
  return {
    cards: groups.map((group) =>
      toGroupNode(
        group,
        nodes.filter((node) => group.memberIds.includes(node.id)),
        !foldedIds.includes(group.id),
        groups
          .filter((other) => other.arrangeId === group.arrangeId)
          .findIndex((other) => other.id === group.id),
        nodes.find((node) => node.id === group.arrangeId)
      )
    ),
    hiddenNodeIds: groups
      .filter((group) => foldedIds.includes(group.id))
      .flatMap((group) => group.memberIds),
    edges: dropDuplicateEdges(edges.flatMap((edge) => rewireEdge(edge, groups, foldedIds) ?? []))
  }
}
