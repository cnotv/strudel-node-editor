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

const nameOf = (node: StrudelFlowNode, name: string | undefined): string =>
  name !== undefined && name !== '' ? name : getStrudelFlowNodeDefinition(node.data).title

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
      const names = arrange.data.kind === 'arrange' ? (arrange.data.partNames ?? []) : []
      return tails.map((tail, index) => {
        const memberIds = collectMembers(tail.id, edges)
        const members = nodes.filter((node) => memberIds.includes(node.id))
        return {
          id: `part-${arrange.id}-${index}`,
          name: nameOf(tail, names.length === tails.length ? names[index] : undefined),
          tailId: tail.id,
          arrangeId: arrange.id,
          memberIds,
          titles: orderStrudelFlowArrangeParts(members).map(
            (member) => getStrudelFlowNodeDefinition(member.data).title
          )
        }
      })
    })
