import type {
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowPartGroup,
  StrudelFlowPartPanelNode
} from './types'

const PART_PANEL_TYPE = 'partPanel'

// A part of the arrangement that is one node stays that node; a part found without an Arrange
// node is a panel even when one node makes it, such as a lone Mask.
const isInstrumentPart = (group: StrudelFlowPartGroup): boolean =>
  group.memberIds.length > 1 || group.arrangeId === ''

const byPosition = (first: StrudelFlowNode, second: StrudelFlowNode): number =>
  first.position.x - second.position.x || first.position.y - second.position.y

// A node comes after every node of the part that feeds it, so the sections read in cable order.
const orderByCables = (
  members: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  placed: StrudelFlowNode[] = []
): StrudelFlowNode[] => {
  const waiting = members.filter((member) => !placed.includes(member))
  const ready = waiting
    .filter((member) =>
      edges
        .filter((edge) => edge.target === member.id)
        .every((edge) => !waiting.some((other) => other.id === edge.source))
    )
    .sort(byPosition)
  const next = ready[0] ?? [...waiting].sort(byPosition)[0]
  return next === undefined ? placed : orderByCables(members, edges, [...placed, next])
}

const toPanel = (
  group: StrudelFlowPartGroup,
  members: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelFlowPartPanelNode => ({
  id: group.id,
  type: PART_PANEL_TYPE,
  position: {
    x: Math.min(...members.map((member) => member.position.x)),
    y: Math.min(...members.map((member) => member.position.y))
  },
  data: { kind: 'partPanel', group, members: orderByCables(members, edges) }
})

const panelOf = (groups: StrudelFlowPartGroup[], nodeId: string): string | undefined =>
  groups.find((group) => group.memberIds.includes(nodeId))?.id

const rewireEdge = (
  edge: StrudelFlowEdge,
  groups: StrudelFlowPartGroup[]
): StrudelFlowEdge | null => {
  const source = panelOf(groups, edge.source) ?? edge.source
  const target = panelOf(groups, edge.target) ?? edge.target
  return source === target ? null : { ...edge, source, target }
}

const dropDuplicateEdges = (edges: StrudelFlowEdge[]): StrudelFlowEdge[] =>
  edges.filter(
    (edge, index) =>
      edges.findIndex((other) => other.source === edge.source && other.target === edge.target) ===
      index
  )

/**
 * Draws each part of more than one node as one instrument panel that holds its nodes, leaving
 * the patch itself untouched: the nodes of a part are not drawn on their own and the cables that
 * left them run to the panel.
 * @param nodes - every node of the patch
 * @param edges - every cable of the patch
 * @param groups - the parts of the arrangements
 * @returns the panels to draw, the nodes they replace and the cables to draw
 */
export const drawStrudelFlowParts = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  groups: StrudelFlowPartGroup[]
): { panels: StrudelFlowPartPanelNode[]; hiddenNodeIds: string[]; edges: StrudelFlowEdge[] } => {
  const instrumentGroups = groups.filter(isInstrumentPart)
  return {
    panels: instrumentGroups.map((group) =>
      toPanel(
        group,
        nodes.filter((node) => group.memberIds.includes(node.id)),
        edges
      )
    ),
    hiddenNodeIds: instrumentGroups.flatMap((group) => group.memberIds),
    edges: dropDuplicateEdges(edges.flatMap((edge) => rewireEdge(edge, instrumentGroups) ?? []))
  }
}

/**
 * Points a cable drawn to or from a panel at the node of the part that takes it: a cable into
 * the panel enters the first node, and one out of it leaves the last.
 * @param connection - the cable the user drew, which may name a panel at either end
 * @param panels - the panels on the canvas
 * @returns the cable between the part's own nodes
 */
export const resolveStrudelFlowPanelConnection = <
  Connection extends { source: string; target: string }
>(
  connection: Connection,
  panels: StrudelFlowPartPanelNode[]
): Connection => {
  const sourcePanel = panels.find((panel) => panel.id === connection.source)
  const targetPanel = panels.find((panel) => panel.id === connection.target)
  return {
    ...connection,
    source: sourcePanel?.data.group.tailId ?? connection.source,
    target: targetPanel?.data.members[0]?.id ?? connection.target
  }
}
