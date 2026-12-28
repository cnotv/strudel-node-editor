import { countStrudelFlowArrangeLanes, orderStrudelFlowArrangeParts } from './arrangeGrid'
import { getStrudelFlowNodeDefinition } from './nodeDefinitions'
import type { StrudelFlowEdge, StrudelFlowNode, StrudelFlowPartGroup } from './types'

const edgesInto = (edges: StrudelFlowEdge[], nodeId: string): StrudelFlowEdge[] =>
  edges.filter((edge) => edge.target === nodeId)

const collectUpstream = (nodeId: string, edges: StrudelFlowEdge[], members: string[]): string[] => {
  const feedsOnlyMembers = edges
    .filter((edge) => edge.source === nodeId)
    .every((edge) => members.includes(edge.target))
  return feedsOnlyMembers ? collectSources(nodeId, edges, [...members, nodeId]) : members
}

const collectSources = (nodeId: string, edges: StrudelFlowEdge[], members: string[]): string[] =>
  edgesInto(edges, nodeId).reduce(
    (found, edge) =>
      found.includes(edge.source) ? found : collectUpstream(edge.source, edges, found),
    members
  )

// A node belongs to a part only while everything it feeds is in that part too, so a Chords node
// shared by several parts stays on the canvas instead of vanishing into one of them.
const collectMembers = (tailId: string, edges: StrudelFlowEdge[]): string[] =>
  collectSources(tailId, edges, [tailId])

const KIT_NAME = 'drums'

const nameParts = (declared: string[], fallbacks: string[]): string[] =>
  fallbacks.map((fallback, index) => {
    const name = declared[index]
    const base = name !== undefined && name !== '' ? name : fallback
    const earlier = fallbacks
      .slice(0, index)
      .filter((_, otherIndex) => (declared[otherIndex] || fallbacks[otherIndex]) === base).length
    return earlier === 0 ? base : `${base} ${earlier + 1}`
  })

/**
 * Finds the nodes that make each part of an arrangement, in lane order.
 * @param nodes - every node on the canvas
 * @param edges - every cable
 * @returns one group per part, naming the nodes that belong to it
 */
export const findStrudelFlowPartGroups = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelFlowPartGroup[] =>
  nodes
    .filter((node) => node.data.kind === 'arrange')
    .flatMap((arrange) => {
      const tails = orderStrudelFlowArrangeParts(
        edgesInto(edges, arrange.id).flatMap((edge) =>
          nodes.filter((node) => node.id === edge.source)
        )
      )
      const declared = arrange.data.kind === 'arrange' ? (arrange.data.partNames ?? []) : []
      const parts = tails.map((tail) => {
        const memberIds = collectMembers(tail.id, edges)
        return {
          tail,
          memberIds,
          titles: orderStrudelFlowArrangeParts(
            nodes.filter((node) => memberIds.includes(node.id))
          ).map((member) => getStrudelFlowNodeDefinition(member.data).title)
        }
      })
      const fallbacks = parts.flatMap(({ tail, titles }) =>
        tail.data.kind === 'beats' && countStrudelFlowArrangeLanes(tail) > 1
          ? tail.data.rows.map((row) => row.sound)
          : [titles[0] ?? '']
      )
      const laneNames = nameParts(declared.length === fallbacks.length ? declared : [], fallbacks)
      return parts.reduce<{ groups: StrudelFlowPartGroup[]; laneStart: number }>(
        ({ groups, laneStart }, { tail, memberIds, titles }, index) => {
          const laneCount = countStrudelFlowArrangeLanes(tail)
          const namesOfPart = laneNames.slice(laneStart, laneStart + laneCount)
          return {
            laneStart: laneStart + laneCount,
            groups: [
              ...groups,
              {
                id: `part-${arrange.id}-${index}`,
                name: laneCount > 1 ? KIT_NAME : (namesOfPart[0] ?? ''),
                tailId: tail.id,
                arrangeId: arrange.id,
                memberIds,
                titles: laneCount > 1 ? namesOfPart : titles,
                laneNames: namesOfPart
              }
            ]
          }
        },
        { groups: [], laneStart: 0 }
      ).groups
    })
