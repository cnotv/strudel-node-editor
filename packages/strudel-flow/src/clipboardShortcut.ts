import { isTypingTarget } from './shortcutTarget'
import type { StrudelFlowClipboardAction } from './types'

const ACTION_BY_KEY: Record<string, StrudelFlowClipboardAction> = {
  c: 'copy',
  v: 'paste',
  d: 'duplicate'
}

/**
 * Reads a key press as a copy, paste or duplicate: Cmd or Ctrl with C, V or D. Anything with Shift
 * or Alt, a held key, or a key typed in a field is left alone.
 * @param event - the key press
 * @returns the action, or null when the key is not one of the three
 */
export const readClipboardAction = (event: KeyboardEvent): StrudelFlowClipboardAction | null => {
  const isModified = event.ctrlKey !== event.metaKey
  const isPlain = !event.shiftKey && !event.altKey && !event.repeat && !isTypingTarget(event.target)
  return isModified && isPlain ? (ACTION_BY_KEY[event.key.toLowerCase()] ?? null) : null
}
