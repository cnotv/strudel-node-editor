export type ConnectionTargetState = 'compatible' | 'incompatible'

/**
 * Sorts the canvas nodes into those that would take the cable being dragged and those that
 * would refuse it, so the canvas can show the answer before the cable is dropped.
 * @param nodeIds - every node the canvas draws
 * @param startNodeId - the node the cable is dragged from
 * @param canAccept - whether a node may be connected to from the start node
 * @returns the state of each node, the start node and the refusers marked incompatible
 */
export const classifyConnectionTargets = (
  nodeIds: string[],
  startNodeId: string,
  canAccept: (nodeId: string) => boolean
): Record<string, ConnectionTargetState> =>
  Object.fromEntries(
    nodeIds.map((nodeId) => [
      nodeId,
      nodeId !== startNodeId && canAccept(nodeId) ? 'compatible' : 'incompatible'
    ])
  )
