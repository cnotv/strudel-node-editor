import { orderStrudelFlowArrangeParts } from './arrangeGrid'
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
          tailId: tail.id,
          memberIds,
          titles: orderStrudelFlowArrangeParts(
            nodes.filter((node) => memberIds.includes(node.id))
          ).map((member) => getStrudelFlowNodeDefinition(member.data).title)
        }
      })
      const names = nameParts(
        declared.length === parts.length ? declared : [],
        parts.map(({ titles }) => titles[0] ?? '')
      )
      return parts.map((part, index) => ({
        ...part,
        id: `part-${arrange.id}-${index}`,
        name: names[index],
        arrangeId: arrange.id
      }))
    })
