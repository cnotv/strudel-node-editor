import { STRUDEL_FLOW_NODE_START_X, STRUDEL_FLOW_NODE_START_Y } from './config'
import { findComponents } from './compileStrudelFlow'
import { readStrudelFlowNodeSize } from './layout'
import type { StrudelFlowEdge, StrudelFlowNode, StrudelFlowNodePosition } from './types'

const COLUMN_GAP = 96
const ROW_GAP = 32
const GROUP_GAP = 96

// Pushes each node one column right of whatever feeds it, one pass per node so the result settles
// for any graph and a loop, which never settles, stops after the last pass.
const readDepths = (members: StrudelFlowNode[], edges: StrudelFlowEdge[]): number[] => {
  const ids = members.map(({ id }) => id)
  const relaxed = ids.reduce<number[]>(
    (depths) =>
      depths.map((depth, index) =>
        edges
          .filter((edge) => edge.target === ids[index] && ids.includes(edge.source))
          .reduce((deepest, edge) => Math.max(deepest, depths[ids.indexOf(edge.source)] + 1), depth)
      ),
    ids.map(() => 0)
  )
  const columns = [...new Set(relaxed)].sort((left, right) => left - right)
  return relaxed.map((depth) => columns.indexOf(depth))
}

const readTop = (members: StrudelFlowNode[]): number =>
  Math.min(...members.map((node) => node.position.y))

const sumWithGap = (sizes: number[], gap: number): number =>
  sizes.reduce((total, size) => total + size + gap, 0)

const placeLayer = (
  layer: StrudelFlowNode[],
  x: number,
  top: number
): { positions: [string, StrudelFlowNodePosition][]; bottom: number } => {
  const ordered = [...layer].sort(
    (left, right) => left.position.y - right.position.y || left.position.x - right.position.x
  )
  const placed = ordered.reduce<{ positions: [string, StrudelFlowNodePosition][]; next: number }>(
    (state, node) => ({
      positions: [...state.positions, [node.id, { x, y: state.next }]],
      next: state.next + readStrudelFlowNodeSize(node).height + ROW_GAP
    }),
    { positions: [], next: top }
  )
  return { positions: placed.positions, bottom: placed.next - ROW_GAP }
}

const arrangeComponent = (
  members: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  top: number
): { positions: [string, StrudelFlowNodePosition][]; bottom: number } => {
  const depths = readDepths(members, edges)
  const layerCount = Math.max(...depths) + 1
  const layers = Array.from({ length: layerCount }, (_, depth) =>
    members.filter((_, index) => depths[index] === depth)
  )
  const layerWidths = layers.map((layer) =>
    Math.max(0, ...layer.map((node) => readStrudelFlowNodeSize(node).width))
  )
  return layers.reduce<{ positions: [string, StrudelFlowNodePosition][]; bottom: number }>(
    (state, layer, depth) => {
      const x = STRUDEL_FLOW_NODE_START_X + sumWithGap(layerWidths.slice(0, depth), COLUMN_GAP)
      const placed = placeLayer(layer, x, top)
      return {
        positions: [...state.positions, ...placed.positions],
        bottom: Math.max(state.bottom, placed.bottom)
      }
    },
    { positions: [], bottom: top }
  )
}

/**
 * Lays the patch out the way the sound travels: left to right, an instrument first and each
 * effect in the column after the one that feeds it. Connected groups are stacked one under the
 * other, and nodes in a column keep their order from top to bottom, so tidying twice changes
 * nothing the second time.
 * @param nodes - every node, with measured sizes where the canvas has them
 * @param edges - every cable
 * @returns the nodes at their new positions, in the same order
 */
export const arrangeStrudelFlowNodes = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelFlowNode[] => {
  const groups = findComponents(nodes, edges)
    .map((ids) => nodes.filter((node) => ids.includes(node.id)))
    .sort((left, right) => readTop(left) - readTop(right))
  const positions = new Map(
    groups.reduce<{ positions: [string, StrudelFlowNodePosition][]; top: number }>(
      (state, members) => {
        const arranged = arrangeComponent(members, edges, state.top)
        return {
          positions: [...state.positions, ...arranged.positions],
          top: arranged.bottom + GROUP_GAP
        }
      },
      { positions: [], top: STRUDEL_FLOW_NODE_START_Y }
    ).positions
  )
  return nodes.map((node) => ({ ...node, position: positions.get(node.id) ?? node.position }))
}
