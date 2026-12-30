import { isStrudelFlowDataMuted, planStrudelFlowSoloUpdates } from './muteSolo'
import { isStrudelFlowSoloed } from './solo'
import { isTypingTarget } from './shortcutTarget'
import type {
  StrudelFlowAuditionSnapshot,
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowNodeUpdate
} from './types'

const AUDITION_KEY = 's'

/**
 * Whether a key press is the audition key: a bare S, not held, outside a field or control.
 * @param event - the key press
 * @returns true when S should start or end an audition
 */
export const isAuditionKey = (event: KeyboardEvent): boolean =>
  event.key.toLowerCase() === AUDITION_KEY &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !event.shiftKey &&
  !event.repeat &&
  !isTypingTarget(event.target)

/**
 * The mute changes that let a node be heard on its own for as long as a key is held, and what
 * each instrument was before, so letting go can undo them exactly.
 * @param nodes - every node in the patch
 * @param edges - every cable
 * @param nodeId - the node to audition
 * @returns the updates and the snapshot, or null when there is nothing to change (the node is
 * already alone, or is not something that sounds)
 */
export const planAuditionStart = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  nodeId: string
): { updates: StrudelFlowNodeUpdate[]; snapshot: StrudelFlowAuditionSnapshot } | null => {
  const updates =
    !nodes.some(({ id }) => id === nodeId) || isStrudelFlowSoloed(nodes, edges, nodeId)
      ? []
      : planStrudelFlowSoloUpdates(nodes, edges, nodeId)
  if (updates.length === 0) {
    return null
  }
  return {
    updates,
    snapshot: Object.fromEntries(
      updates.flatMap(({ nodeId: changedId }) => {
        const node = nodes.find(({ id }) => id === changedId)
        return node === undefined ? [] : [[changedId, isStrudelFlowDataMuted(node.data)]]
      })
    )
  }
}

/**
 * The mute changes that put every instrument back the way it was before the audition. A node
 * the user changed or removed in the meantime is left as it is now.
 * @param nodes - every node in the patch now
 * @param snapshot - what each instrument was before the audition
 * @returns the updates that restore the mute flags that differ
 */
export const planAuditionEnd = (
  nodes: StrudelFlowNode[],
  snapshot: StrudelFlowAuditionSnapshot
): StrudelFlowNodeUpdate[] =>
  nodes.flatMap((node) =>
    node.id in snapshot && isStrudelFlowDataMuted(node.data) !== snapshot[node.id]
      ? [{ nodeId: node.id, data: { ...node.data, muted: snapshot[node.id] } }]
      : []
  )
