import {
  findStrudelFlowLaneNodeId,
  getStrudelFlowNodeDefinition,
  isStrudelFlowDataMuted,
  isStrudelFlowInstrumentKind,
  isStrudelFlowSoloed
} from '@webgamekit/strudel-flow'
import type { StrudelFlowEdge, StrudelFlowNode } from '@webgamekit/strudel-flow'
import type { StrudelTimelineLane } from '../types'

const readNodeTitle = (node: StrudelFlowNode): string =>
  node.data.kind === 'function'
    ? node.data.name
    : getStrudelFlowNodeDefinition(node.data.kind).title

/**
 * Ties each lane to the instrument that plays it, so the timeline can mute and solo through the
 * same flags as the node. A muted instrument plays no notes, so it has no measured lane; it gets
 * an empty row so it can be unmuted from where it was muted.
 * @param lanes - the lanes measured from the playing code
 * @param code - the code the lanes were measured from
 * @param nodes - the patch's nodes
 * @param edges - the patch's cables
 * @returns the lanes with their instrument and its state, then a row per muted instrument left out
 */
export const attachLaneControls = (
  lanes: StrudelTimelineLane[],
  code: string,
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): StrudelTimelineLane[] => {
  const controlled = lanes.map((lane) => {
    const nodeId = findStrudelFlowLaneNodeId(code, nodes, edges, lane.sourceRanges)
    const node = nodes.find((candidate) => candidate.id === nodeId)
    return node === undefined
      ? lane
      : {
          ...lane,
          nodeId: node.id,
          isMuted: isStrudelFlowDataMuted(node.data),
          isSoloed: isStrudelFlowSoloed(nodes, edges, node.id)
        }
  })
  const shownIds = controlled.flatMap((lane) => lane.nodeId ?? [])
  const mutedRows = nodes
    .filter(
      (node) =>
        isStrudelFlowInstrumentKind(node.data.kind) &&
        isStrudelFlowDataMuted(node.data) &&
        !shownIds.includes(node.id)
    )
    .map((node) => ({
      name: readNodeTitle(node),
      sound: readNodeTitle(node),
      notes: [],
      sourceRanges: [],
      nodeId: node.id,
      isMuted: true,
      isSoloed: false
    }))
  return [...controlled, ...mutedRows]
}
