import { isTypingTarget } from './shortcutTarget'
import type { StrudelFlowSavedViews, StrudelFlowViewRequest, StrudelFlowViewport } from './types'

const DIGIT_CODE = /^Digit([1-9])$/

const isViewport = (value: unknown): value is StrudelFlowViewport =>
  typeof value === 'object' &&
  value !== null &&
  'x' in value &&
  'y' in value &&
  'zoom' in value &&
  [value.x, value.y, value.zoom].every(
    (part) => typeof part === 'number' && Number.isFinite(part)
  ) &&
  Number(value.zoom) > 0

/**
 * Reads the stored views, dropping a slot that is not a number key or does not hold a usable view,
 * so damaged storage never stops the canvas from loading.
 * @param rawValue - the stored text, or null when nothing was stored
 * @returns the views that can be recalled
 */
export const parseSavedViews = (rawValue: string | null): StrudelFlowSavedViews => {
  try {
    const parsed: unknown = JSON.parse(rawValue ?? '{}')
    return typeof parsed === 'object' && parsed !== null
      ? Object.fromEntries(
          Object.entries(parsed).filter(([slot, view]) => /^[1-9]$/.test(slot) && isViewport(view))
        )
      : {}
  } catch {
    return {}
  }
}

/**
 * The views with one slot replaced.
 * @param views - the views saved so far
 * @param slot - the number key to keep the view under
 * @param viewport - where the canvas is now
 * @returns a new set of views
 */
export const withSavedView = (
  views: StrudelFlowSavedViews,
  slot: string,
  viewport: StrudelFlowViewport
): StrudelFlowSavedViews => ({ ...views, [slot]: viewport })

/**
 * Reads a key press as a view request: a number key recalls that view and Shift plus a number key
 * saves the current one. The physical key is read, as Shift turns 1 into another symbol.
 * @param event - the key press
 * @returns the slot and what to do with it, or null when the key is not a view key
 */
export const readViewRequest = (event: KeyboardEvent): StrudelFlowViewRequest | null => {
  const slot = DIGIT_CODE.exec(event.code)?.[1]
  const isViewKey =
    slot !== undefined &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.repeat &&
    !isTypingTarget(event.target)
  return isViewKey ? { slot, action: event.shiftKey ? 'save' : 'recall' } : null
}
