import { findStrudelFlowNodePosition } from '../layout'
import type { StrudelFlowEdge, StrudelFlowNode } from '../types'
import type { StrudelFlowRack } from './types'

const MIN_NODES_IN_RACK = 2

const takeLowest = (values: number[]): number => Math.min(...values)

/**
 * Saves the selected nodes and the cables between them as a rack. Positions are stored relative
 * to the top left of the group, so the rack can be placed anywhere.
 * @param rackId - the id the rack gets
 * @param name - the name the user gave it
 * @param nodes - every node on the canvas
 * @param edges - every cable on the canvas
 * @param selectedNodeIds - the nodes to keep
 * @returns the rack, or null when fewer than two of the ids are nodes
 */
export const createRackFromSelection = (
  rackId: string,
  name: string,
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  selectedNodeIds: string[]
): StrudelFlowRack | null => {
  const selectedNodes = nodes.filter((node) => selectedNodeIds.includes(node.id))
  if (selectedNodes.length < MIN_NODES_IN_RACK) {
    return null
  }
  const left = takeLowest(selectedNodes.map((node) => node.position.x))
  const top = takeLowest(selectedNodes.map((node) => node.position.y))
  const keptIds = selectedNodes.map((node) => node.id)
  return {
    id: rackId,
    name: name.trim(),
    nodes: selectedNodes.map((node) => ({
      id: node.id,
      type: node.type,
      position: { x: node.position.x - left, y: node.position.y - top },
      data: node.data
    })),
    edges: edges
      .filter((edge) => keptIds.includes(edge.source) && keptIds.includes(edge.target))
      .map((edge) => ({ id: edge.id, source: edge.source, target: edge.target }))
  }
}

const nextFreeNodeId = (kind: string, takenIds: string[], index: number): string =>
  takenIds.includes(`${kind}-${index}`)
    ? nextFreeNodeId(kind, takenIds, index + 1)
    : `${kind}-${index}`

/**
 * Copies a rack onto the canvas with fresh node ids, so placing it twice never collides.
 * @param rack - the saved rack
 * @param existingNodes - the nodes already on the canvas
 * @param origin - where the rack's top left goes
 * @returns the nodes and cables to add
 */
export const placeRack = (
  rack: StrudelFlowRack,
  existingNodes: StrudelFlowNode[],
  origin: { x: number; y: number }
): { nodes: StrudelFlowNode[]; edges: StrudelFlowEdge[] } => {
  const placed = rack.nodes.reduce<{ nodes: StrudelFlowNode[]; idByOldId: Record<string, string> }>(
    (state, node) => {
      const takenIds = [...existingNodes, ...state.nodes].map((existing) => existing.id)
      const newId = nextFreeNodeId(node.data.kind, takenIds, 1)
      return {
        nodes: [
          ...state.nodes,
          {
            ...node,
            id: newId,
            position: { x: node.position.x + origin.x, y: node.position.y + origin.y }
          }
        ],
        idByOldId: { ...state.idByOldId, [node.id]: newId }
      }
    },
    { nodes: [], idByOldId: {} }
  )
  return {
    nodes: placed.nodes,
    edges: rack.edges.flatMap((edge) => {
      const source = placed.idByOldId[edge.source]
      const target = placed.idByOldId[edge.target]
      return source === undefined || target === undefined
        ? []
        : [{ id: `${source}-${target}`, source, target }]
    })
  }
}

/**
 * Adds a rack to a canvas, in the free spot a new node of its first kind would take.
 * @param nodes - the nodes on the canvas
 * @param edges - the cables on the canvas
 * @param rack - the saved rack
 * @returns the canvas's nodes and cables with the rack added; unchanged for an empty rack
 */
export const appendRack = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  rack: StrudelFlowRack
): { nodes: StrudelFlowNode[]; edges: StrudelFlowEdge[] } => {
  const [firstNode] = rack.nodes
  if (firstNode === undefined) {
    return { nodes, edges }
  }
  const placed = placeRack(rack, nodes, findStrudelFlowNodePosition(nodes, firstNode.data.kind))
  return { nodes: [...nodes, ...placed.nodes], edges: [...edges, ...placed.edges] }
}
