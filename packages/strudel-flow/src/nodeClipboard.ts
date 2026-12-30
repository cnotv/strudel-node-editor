import { createStrudelFlowEdge, createStrudelFlowNode } from './graphEdits'
import type { StrudelFlowGraph, StrudelFlowNode } from './types'

/** How far a pasted copy sits from what it copies, in canvas units, so it never hides it. */
export const PASTE_OFFSET = 40

/**
 * The selected nodes with the cables that run between them, the part of a patch that can be
 * pasted on its own. A cable to a node outside the selection is left behind.
 * @param graph - the patch's nodes and cables
 * @param nodeIds - the selected nodes
 * @returns the snapshot, with no nodes when none of the ids is in the graph
 */
export const readSelectionSnapshot = (
  graph: StrudelFlowGraph,
  nodeIds: string[]
): StrudelFlowGraph => ({
  nodes: graph.nodes.filter((node) => nodeIds.includes(node.id)),
  edges: graph.edges.filter(
    (edge) => nodeIds.includes(edge.source) && nodeIds.includes(edge.target)
  )
})

/**
 * Adds a copy of a snapshot to a graph: new ids, shifted positions, and the cables between the
 * copies rebuilt, so the copy works the same as the original.
 * @param graph - the patch's nodes and cables
 * @param snapshot - what was copied
 * @param shiftCount - how many times this snapshot has been pasted, so repeats step diagonally
 * @returns the graph with the copy, and the ids of the new nodes
 */
export const pasteSnapshot = (
  graph: StrudelFlowGraph,
  snapshot: StrudelFlowGraph,
  shiftCount: number
): StrudelFlowGraph & { newNodeIds: string[] } => {
  const shift = PASTE_OFFSET * (shiftCount + 1)
  const copies = snapshot.nodes.reduce<{ original: StrudelFlowNode; copy: StrudelFlowNode }[]>(
    (made, original) => {
      const created = createStrudelFlowNode(
        original.data.kind,
        [...graph.nodes, ...made.map(({ copy }) => copy)],
        original.data
      )
      const copy = {
        ...created,
        position: { x: original.position.x + shift, y: original.position.y + shift }
      }
      return [...made, { original, copy }]
    },
    []
  )
  const idOfCopy = (originalId: string): string | undefined =>
    copies.find(({ original }) => original.id === originalId)?.copy.id
  const copiedEdges = snapshot.edges.flatMap((edge) => {
    const source = idOfCopy(edge.source)
    const target = idOfCopy(edge.target)
    return source === undefined || target === undefined
      ? []
      : [createStrudelFlowEdge(source, target)]
  })
  return {
    nodes: [...graph.nodes, ...copies.map(({ copy }) => copy)],
    edges: [...graph.edges, ...copiedEdges],
    newNodeIds: copies.map(({ copy }) => copy.id)
  }
}
