import { isTypingTarget } from './shortcutTarget'

/** What a fit key asks the canvas to frame; an empty list stands for every node. */
export type FitRequest = { nodeIds: string[] }

const FIT_KEY = 'f'

/**
 * Reads a key press as a request to frame nodes: F frames the selection and Shift+F the parts
 * that are playing. Whichever set is empty falls back to the whole patch, so the key never does
 * nothing.
 * @param event - the key press
 * @param selectedNodeIds - the nodes selected on the canvas
 * @param playingNodeIds - the nodes sounding now
 * @returns the nodes to frame, or null when the key is not a fit key
 */
export const readFitRequest = (
  event: KeyboardEvent,
  selectedNodeIds: string[],
  playingNodeIds: string[]
): FitRequest | null => {
  const isFitKey =
    event.key.toLowerCase() === FIT_KEY &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.repeat &&
    !isTypingTarget(event.target)
  return isFitKey ? { nodeIds: event.shiftKey ? playingNodeIds : selectedNodeIds } : null
}
