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

const isMergeNode = (nodeId: string, edges: StrudelFlowEdge[]): boolean =>
  edgesInto(edges, nodeId).length > 1

// Without an Arrange node the song's mix is where cables meet, so a part stops at the node that
// several of them feed and does not carry on into the others.
const collectStandaloneMembers = (
  nodeId: string,
  edges: StrudelFlowEdge[],
  barredIds: string[],
  members: string[]
): string[] =>
  edgesInto(edges, nodeId).reduce((found, edge) => {
    const feedsOnlyMembers = edges
      .filter((other) => other.source === edge.source)
      .every((other) => found.includes(other.target))
    return found.includes(edge.source) || barredIds.includes(edge.source) || !feedsOnlyMembers
      ? found
      : isMergeNode(edge.source, edges)
        ? [...found, edge.source]
        : collectStandaloneMembers(edge.source, edges, barredIds, [...found, edge.source])
  }, members)

const endsChain = (node: StrudelFlowNode, nodes: StrudelFlowNode[], edges: StrudelFlowEdge[]) =>
  edges
    .filter((edge) => edge.source === node.id)
    .every((edge) => {
      const target = nodes.find((candidate) => candidate.id === edge.target)
      return target?.data.kind === 'arrange' || isMergeNode(edge.target, edges)
    })

const SOUND_PREFIX = /^gm_/
const TRAILING_NUMBER = /_\d+$/

// A part is named for what plays it, such as `gm_slap_bass_1` as "slap bass", else for its first
// node that is not a machine.
const nameStandalonePart = (ordered: StrudelFlowNode[]): string => {
  const voice = ordered.find((member) => member.data.kind === 'voice')
  if (voice?.data.kind === 'voice') {
    return voice.data.sound
      .replace(SOUND_PREFIX, '')
      .replace(TRAILING_NUMBER, '')
      .replaceAll('_', ' ')
  }
  const first = ordered.find((member) => member.data.kind !== 'machine') ?? ordered[0]
  return first === undefined ? '' : getStrudelFlowNodeDefinition(first.data).title
}

const findStandaloneGroups = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  taken: string[]
): StrudelFlowPartGroup[] => {
  // A kit and an Arrange node are panels of their own, so no part takes them in.
  const barredIds = [
    ...taken,
    ...nodes
      .filter((node) => node.data.kind === 'arrange' || node.data.kind === 'beats')
      .map((node) => node.id)
  ]
  return nodes
    .filter((node) => !barredIds.includes(node.id) && endsChain(node, nodes, edges))
    .reduce<StrudelFlowPartGroup[]>((groups, tail) => {
      if (groups.some((group) => group.memberIds.includes(tail.id))) {
        return groups
      }
      const memberIds = isMergeNode(tail.id, edges)
        ? [tail.id]
        : collectStandaloneMembers(tail.id, edges, barredIds, [tail.id])
      const ordered = orderStrudelFlowArrangeParts(
        nodes.filter((node) => memberIds.includes(node.id))
      )
      // A lone machine already draws as a panel, so a part needs something besides one.
      if (!ordered.some((member) => member.data.kind !== 'machine')) {
        return groups
      }
      const titles = ordered.map((member) => getStrudelFlowNodeDefinition(member.data).title)
      const name = nameStandalonePart(ordered)
      return [
        ...groups,
        {
          id: `part-${tail.id}`,
          name,
          tailId: tail.id,
          arrangeId: '',
          memberIds,
          titles,
          laneNames: [name]
        }
      ]
    }, [])
}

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
 * Finds the nodes that make each part of a song: those cabled into an Arrange node in lane order,
 * then every other chain of nodes that ends where cables meet or at the end of the patch.
 * @param nodes - every node on the canvas
 * @param edges - every cable
 * @returns one group per part, naming the nodes that belong to it
 */
export const findStrudelFlowPartGroups = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelFlowPartGroup[] => {
  const arranged = findArrangedGroups(nodes, edges)
  return [
    ...arranged,
    ...findStandaloneGroups(
      nodes,
      edges,
      arranged.flatMap((group) => group.memberIds)
    )
  ]
}

const findArrangedGroups = (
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
