import type { StrudelFlowEdge } from './types'

type Cable = Pick<StrudelFlowEdge, 'id' | 'source' | 'target'>

export type SignalPath = {
  nodeIds: string[]
  edgeIds: string[]
}

const reachFrom = (
  frontier: string[],
  cables: Cable[],
  follow: (cable: Cable) => [from: string, to: string],
  reached: string[] = frontier
): string[] => {
  const next = cables
    .map(follow)
    .filter(([from, to]) => frontier.includes(from) && !reached.includes(to))
    .map(([, to]) => to)
  const fresh = next.filter((nodeId, index) => next.indexOf(nodeId) === index)
  return fresh.length === 0 ? reached : reachFrom(fresh, cables, follow, [...reached, ...fresh])
}

/**
 * Everything a sound passes through to and from the given nodes: the nodes upstream that feed
 * them, the nodes downstream that they feed, and the cables between all of those.
 * @param nodeIds - the nodes to start from, such as the selection
 * @param cables - every cable in the graph
 * @returns the nodes and cables on the path, the starting nodes included
 */
export const readSignalPath = (nodeIds: string[], cables: Cable[]): SignalPath => {
  const upstream = reachFrom(nodeIds, cables, ({ source, target }) => [target, source])
  const downstream = reachFrom(nodeIds, cables, ({ source, target }) => [source, target])
  const onPath = [...upstream, ...downstream.filter((nodeId) => !upstream.includes(nodeId))]
  return {
    nodeIds: onPath,
    edgeIds: cables
      .filter(
        ({ source, target }) =>
          (upstream.includes(source) && upstream.includes(target)) ||
          (downstream.includes(source) && downstream.includes(target))
      )
      .map(({ id }) => id)
  }
}
