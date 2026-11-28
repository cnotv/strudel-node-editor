import {
  findStrudelFlowInstrumentIdsBySound,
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

// A lane whose notes are written in a setup variable has no code range on any node, so it is
// tied to the canvas by its sound: the nth such lane of a sound takes the nth instrument wired to
// a voice of that sound, and the last one takes the rest.
const resolveLaneNodeIds = (
  lanes: StrudelTimelineLane[],
  code: string,
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[]
): (string | null)[] => {
  const byRange = lanes.map((lane) =>
    findStrudelFlowLaneNodeId(code, nodes, edges, lane.sourceRanges)
  )
  return lanes.map((lane, laneIndex) => {
    if (byRange[laneIndex] !== null) {
      return byRange[laneIndex]
    }
    const candidates = findStrudelFlowInstrumentIdsBySound(nodes, edges, lane.sound)
    const earlierSameSound = lanes.filter(
      (other, otherIndex) =>
        otherIndex < laneIndex && byRange[otherIndex] === null && other.sound === lane.sound
    ).length
    return candidates[Math.min(earlierSameSound, candidates.length - 1)] ?? null
  })
}

// What a muted instrument showed before it went quiet, so its lane stays where it was.
const rememberedRowsOf = (
  node: StrudelFlowNode,
  previousLanes: StrudelTimelineLane[]
): { lane: StrudelTimelineLane; index: number }[] => {
  const remembered = previousLanes.flatMap((lane, index) =>
    lane.nodeId === node.id ? [{ lane: { ...lane, isMuted: true, isSoloed: false }, index }] : []
  )
  return remembered.length > 0
    ? remembered
    : [
        {
          index: Number.POSITIVE_INFINITY,
          lane: {
            name: readNodeTitle(node),
            sound: readNodeTitle(node),
            notes: [],
            sourceRanges: [],
            nodeId: node.id,
            isMuted: true,
            isSoloed: false
          }
        }
      ]
}

/**
 * Ties each lane to the instrument that plays it, so the timeline can mute and solo through the
 * same flags as the node. A muted instrument plays no notes, so it has no measured lane; its lane
 * from before it was muted stays in place, and one never seen is an empty row at the end, so it
 * can be unmuted from where it was muted.
 * @param lanes - the lanes measured from the playing code
 * @param code - the code the lanes were measured from
 * @param nodes - the patch's nodes
 * @param edges - the patch's cables
 * @param previousLanes - the lanes this returned last time, to keep a muted instrument's lane
 * @returns the lanes with their instrument and its state
 */
export const attachLaneControls = (
  lanes: StrudelTimelineLane[],
  code: string,
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  previousLanes: StrudelTimelineLane[] = []
): StrudelTimelineLane[] => {
  const nodeIds = resolveLaneNodeIds(lanes, code, nodes, edges)
  const controlled = lanes.map((lane, laneIndex) => {
    const node = nodes.find((candidate) => candidate.id === nodeIds[laneIndex])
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
  return nodes
    .filter(
      (node) =>
        isStrudelFlowInstrumentKind(node.data.kind) &&
        isStrudelFlowDataMuted(node.data) &&
        !shownIds.includes(node.id)
    )
    .flatMap((node) => rememberedRowsOf(node, previousLanes))
    .sort((first, second) => first.index - second.index)
    .reduce(
      (rows, { lane, index }) => [...rows.slice(0, index), lane, ...rows.slice(index)],
      controlled
    )
}
