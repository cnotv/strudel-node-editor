import { PART_PANEL_HEADER, PART_PANEL_PADDING } from './partPanels'
import type {
  StrudelFlowMeasuredNode,
  StrudelFlowNodePosition,
  StrudelFlowPartGroup
} from './types'

const PART_GAP = 24

type Box = { left: number; top: number; right: number; bottom: number }

const boxOf = (node: StrudelFlowMeasuredNode): Box => ({
  left: node.position.x,
  top: node.position.y,
  right: node.position.x + node.dimensions.width,
  bottom: node.position.y + node.dimensions.height
})

const panelBoxOf = (members: StrudelFlowMeasuredNode[]): Box => {
  const boxes = members.map(boxOf)
  return {
    left: Math.min(...boxes.map((box) => box.left)) - PART_PANEL_PADDING,
    top: Math.min(...boxes.map((box) => box.top)) - PART_PANEL_HEADER,
    right: Math.max(...boxes.map((box) => box.right)) + PART_PANEL_PADDING,
    bottom: Math.max(...boxes.map((box) => box.bottom)) + PART_PANEL_PADDING
  }
}

const isBlocking = (panel: Box, other: Box): boolean =>
  panel.left < other.right + PART_GAP &&
  other.left < panel.right + PART_GAP &&
  panel.top < other.bottom + PART_GAP &&
  other.top < panel.bottom + PART_GAP

const shiftDown = (
  members: StrudelFlowMeasuredNode[],
  distance: number
): StrudelFlowMeasuredNode[] =>
  members.map((member) => ({
    ...member,
    position: { ...member.position, y: member.position.y + distance }
  }))

// Each move puts the panel below the blocker it hit, so the search ends.
const clearObstacles = (
  members: StrudelFlowMeasuredNode[],
  obstacles: Box[]
): StrudelFlowMeasuredNode[] => {
  const panel = panelBoxOf(members)
  const blocker = obstacles.find((obstacle) => isBlocking(panel, obstacle))
  return blocker === undefined
    ? members
    : clearObstacles(shiftDown(members, blocker.bottom + PART_GAP - panel.top), obstacles)
}

/**
 * Moves each part down until its panel, header included, clears every node and panel above it,
 * so no instrument is drawn over another and no panel covers a node that is not part of it.
 * @param groups - the parts of the arrangements
 * @param nodes - every node with its measured size
 * @returns the new position of each node that had to move
 */
export const separateStrudelFlowParts = (
  groups: StrudelFlowPartGroup[],
  nodes: StrudelFlowMeasuredNode[]
): { id: string; position: StrudelFlowNodePosition }[] => {
  const partMemberIds = groups
    .filter((group) => group.memberIds.length > 1)
    .flatMap((g) => g.memberIds)
  const loose = nodes.filter((node) => !partMemberIds.includes(node.id)).map(boxOf)
  const ordered = groups
    .filter((group) => group.memberIds.length > 1)
    .map((group) => nodes.filter((node) => group.memberIds.includes(node.id)))
    .filter((members) => members.length > 0)
    .sort((first, second) => panelBoxOf(first).top - panelBoxOf(second).top)
  const placed = ordered.reduce<{ obstacles: Box[]; settled: StrudelFlowMeasuredNode[] }>(
    ({ obstacles, settled }, members) => {
      const cleared = clearObstacles(members, obstacles)
      return {
        obstacles: [...obstacles, panelBoxOf(cleared)],
        settled: [...settled, ...cleared]
      }
    },
    { obstacles: loose, settled: [] }
  )
  return placed.settled
    .filter((node) => {
      const original = nodes.find((candidate) => candidate.id === node.id)
      return original !== undefined && original.position.y !== node.position.y
    })
    .map((node) => ({ id: node.id, position: node.position }))
}
