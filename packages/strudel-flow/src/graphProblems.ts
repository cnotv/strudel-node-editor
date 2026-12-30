import { findComponents } from './compileStrudelFlow'
import { isStrudelFlowInstrument, isStrudelFlowSourceNode } from './nodeDefaults'
import type { StrudelFlowEdge, StrudelFlowGraphProblems, StrudelFlowNode } from './types'

const INSTRUMENT_INPUT_CABLE = 'An instrument cannot take an input. Remove this cable.'
const INSTRUMENT_INPUT_NODE = 'A cable feeds this instrument, but instruments only play.'
const LOOP_NODE = 'This node is part of a loop. An effect cannot feed back into itself.'
const UNFED_EFFECT = 'Nothing feeds this node, so it makes no sound.'

const toRecord = (entries: [string, string][]): Record<string, string> =>
  Object.fromEntries(entries)

const findInstrumentInputCables = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelFlowEdge[] =>
  edges.filter((edge) => {
    const target = nodes.find((node) => node.id === edge.target)
    return target !== undefined && isStrudelFlowInstrument(target.data)
  })

const collectDownstream = (
  nodeId: string,
  edges: StrudelFlowEdge[],
  reached: string[] = []
): string[] =>
  edges
    .filter((edge) => edge.source === nodeId)
    .reduce(
      (collected, edge) =>
        collected.includes(edge.target)
          ? collected
          : collectDownstream(edge.target, edges, [...collected, edge.target]),
      reached
    )

// Only the nodes a signal can travel out of and back into, so a node that merely sits beside a
// loop is not marked along with it.
const findLoopedNodeIds = (nodes: StrudelFlowNode[], edges: StrudelFlowEdge[]): string[] =>
  nodes.filter(({ id }) => collectDownstream(id, edges).includes(id)).map(({ id }) => id)

const findUnfedNodeIds = (nodes: StrudelFlowNode[], edges: StrudelFlowEdge[]): string[] =>
  findComponents(nodes, edges)
    .filter((componentIds) => {
      const members = nodes.filter((node) => componentIds.includes(node.id))
      return !members.some((node) => isStrudelFlowSourceNode(node, edges))
    })
    .flatMap((componentIds) =>
      nodes
        .filter(({ id, data }) => componentIds.includes(id) && data.kind === 'function')
        .map(({ id }) => id)
    )

/**
 * Finds what stops the patch from sounding, at the node or cable where it is wrong, so the canvas
 * can mark it in place instead of leaving the reason in a banner or the console.
 * @param nodes - every node
 * @param edges - every cable
 * @returns a message for each node and cable at fault, keyed by id
 */
export const readStrudelFlowGraphProblems = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelFlowGraphProblems => {
  const inputCables = findInstrumentInputCables(nodes, edges)
  return {
    cables: toRecord(inputCables.map((edge) => [edge.id, INSTRUMENT_INPUT_CABLE])),
    nodes: {
      ...toRecord(findUnfedNodeIds(nodes, edges).map((id) => [id, UNFED_EFFECT])),
      ...toRecord(findLoopedNodeIds(nodes, edges).map((id) => [id, LOOP_NODE])),
      ...toRecord(inputCables.map((edge) => [edge.target, INSTRUMENT_INPUT_NODE]))
    }
  }
}
