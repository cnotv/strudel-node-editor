import { canConnectStrudelFlowNodes } from './connections'
import { findStrudelFlowNodePosition } from './layout'
import { createStrudelFlowNodeData } from './nodeDefaults'
import type {
  StrudelFlowEdge,
  StrudelFlowGraph,
  StrudelFlowNode,
  StrudelFlowNodeData,
  StrudelFlowNodeKind
} from './types'

const nextNodeId = (kind: StrudelFlowNodeKind, nodes: StrudelFlowNode[], index: number): string =>
  nodes.some((node) => node.id === `${kind}-${index}`)
    ? nextNodeId(kind, nodes, index + 1)
    : `${kind}-${index}`

/**
 * A cable between two nodes, named after them so the same pair can only be cabled once.
 * @param source - the node the cable leaves
 * @param target - the node the cable enters
 * @returns the edge
 */
export const createStrudelFlowEdge = (source: string, target: string): StrudelFlowEdge => ({
  id: `${source}-${target}`,
  source,
  target
})

/**
 * A new node with a free id, placed where the layout has room.
 * @param kind - what kind of node to make
 * @param nodes - the nodes already in the patch
 * @param data - starting data, or the kind's defaults when omitted
 * @returns the node, not yet added to anything
 */
export const createStrudelFlowNode = (
  kind: StrudelFlowNodeKind,
  nodes: StrudelFlowNode[],
  data?: StrudelFlowNodeData
): StrudelFlowNode => ({
  id: nextNodeId(kind, nodes, 1),
  type: 'strudel',
  position: findStrudelFlowNodePosition(nodes, kind),
  data: data ?? createStrudelFlowNodeData(kind)
})

/**
 * Adds a node and cables the given node into it, when the patch allows that cable.
 * @param graph - the patch's nodes and cables
 * @param sourceNodeId - the node whose output feeds the new one
 * @param kind - what kind of node to add
 * @param data - starting data, or the kind's defaults when omitted
 * @returns the graph with the node, and the cable when it was allowed
 */
export const appendStrudelFlowNodeAfter = (
  graph: StrudelFlowGraph,
  sourceNodeId: string,
  kind: StrudelFlowNodeKind,
  data?: StrudelFlowNodeData
): StrudelFlowGraph => {
  const node = createStrudelFlowNode(kind, graph.nodes, data)
  const nodes = [...graph.nodes, node]
  return {
    nodes,
    edges: canConnectStrudelFlowNodes(sourceNodeId, node.id, nodes, graph.edges)
      ? [...graph.edges, createStrudelFlowEdge(sourceNodeId, node.id)]
      : graph.edges
  }
}

/**
 * Puts a new node in the middle of an existing cable: A to B becomes A to the node to B.
 * @param graph - the patch's nodes and cables
 * @param edgeId - the cable to cut
 * @param kind - what kind of node to insert
 * @param data - starting data, or the kind's defaults when omitted
 * @returns the graph with the node spliced in, or the graph untouched when the cable is unknown
 */
export const insertStrudelFlowNodeIntoCable = (
  graph: StrudelFlowGraph,
  edgeId: string,
  kind: StrudelFlowNodeKind,
  data?: StrudelFlowNodeData
): StrudelFlowGraph => {
  const cable = graph.edges.find((edge) => edge.id === edgeId)
  if (cable === undefined) {
    return graph
  }
  const node = createStrudelFlowNode(kind, graph.nodes, data)
  return {
    nodes: [...graph.nodes, node],
    edges: [
      ...graph.edges.filter((edge) => edge.id !== edgeId),
      createStrudelFlowEdge(cable.source, node.id),
      createStrudelFlowEdge(node.id, cable.target)
    ]
  }
}
