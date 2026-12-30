import { isTypingTarget } from './shortcutTarget'

const ARRANGE_KEY = 'a'

/**
 * Whether a key press asks to tidy the canvas: Shift+A, outside a field and not held.
 * @param event - the key press
 * @returns true when the nodes should be arranged
 */
export const isArrangeKey = (event: KeyboardEvent): boolean =>
  event.key.toLowerCase() === ARRANGE_KEY &&
  event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !event.repeat &&
  !isTypingTarget(event.target)
