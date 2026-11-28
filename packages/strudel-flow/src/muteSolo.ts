import { getStrudelFlowNodeCodeRanges, findStrudelFlowPlayingNodeIds } from './nodeCodeRange'
import { planStrudelFlowSolo } from './solo'
import type {
  StrudelFlowCodeRange,
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowNodeData
} from './types'

/**
 * Whether an instrument's data silences it.
 * @param data - the node's data
 * @returns true when the instrument is muted
 */
export const isStrudelFlowDataMuted = (data: StrudelFlowNodeData): boolean =>
  'muted' in data && data.muted === true

/**
 * The data of an instrument after its mute button is pressed.
 * @param data - the instrument's data
 * @returns a copy with the muted flag flipped
 */
export const toggleStrudelFlowMute = (data: StrudelFlowNodeData): StrudelFlowNodeData =>
  Object.assign({}, data, { muted: !isStrudelFlowDataMuted(data) })

/**
 * The data every instrument takes when a solo is pressed, so the canvas and the timeline apply
 * the same change.
 * @param nodes - every node on the canvas
 * @param edges - every cable
 * @param nodeId - the instrument or voice that was soloed
 * @returns the nodes whose data changes, each with its new data
 */
export const planStrudelFlowSoloUpdates = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  nodeId: string
): { nodeId: string; data: StrudelFlowNodeData }[] =>
  planStrudelFlowSolo(nodes, edges, nodeId).flatMap((change) => {
    const target = nodes.find((node) => node.id === change.nodeId)
    return target === undefined
      ? []
      : [{ nodeId: change.nodeId, data: { ...target.data, muted: change.muted } }]
  })

/**
 * Finds the instrument that plays a timeline lane, so the lane can carry its mute and solo.
 * @param code - the program the lane was measured from
 * @param nodes - the patch's nodes
 * @param edges - the patch's cables
 * @param laneRanges - the spans of code behind the lane's notes
 * @returns the id of the instrument, or null when no node owns the lane's code
 */
export const findStrudelFlowLaneNodeId = (
  code: string,
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  laneRanges: StrudelFlowCodeRange[]
): string | null =>
  findStrudelFlowPlayingNodeIds(
    getStrudelFlowNodeCodeRanges(code, nodes, edges),
    [laneRanges.map((range) => range.from)],
    nodes,
    edges
  )[0] ?? null
