import { STRUDEL_CODE_FONT_OFFSET_MAX_PX, STRUDEL_CODE_FONT_OFFSET_MIN_PX } from './config'
import type { StrudelShortcutKeyEvent } from './types'

/**
 * Keeps a font size change inside what the editor allows.
 * @param offsetPixels - the wanted change from the default size, in pixels
 * @returns the offset, no smaller or larger than the limits
 */
export const clampCodeFontOffset = (offsetPixels: number): number =>
  Math.min(STRUDEL_CODE_FONT_OFFSET_MAX_PX, Math.max(STRUDEL_CODE_FONT_OFFSET_MIN_PX, offsetPixels))

/**
 * The font size change that was stored, which anyone can have edited, so anything that is not a
 * whole number falls back to the default size.
 * @param storedText - the stored value, or null when nothing is stored
 * @returns the offset in pixels, 0 for the default size
 */
export const readStoredCodeFontOffset = (storedText: string | null): number => {
  const parsed = Number(storedText)
  return storedText !== null && Number.isInteger(parsed) ? clampCodeFontOffset(parsed) : 0
}

/**
 * Whether long lines wrap, which they do unless the player turned it off.
 * @param storedText - the stored value, or null when nothing is stored
 * @returns false only when it was stored as off
 */
export const readStoredCodeWrap = (storedText: string | null): boolean => storedText !== 'off'

/**
 * Whether the steps that are sounding are boxed in the code.
 * @param storedText - the stored value, or null when nothing is stored
 * @returns false only when it was stored as off
 */
export const readStoredStepHighlight = (storedText: string | null): boolean => storedText !== 'off'

type CodeFontKeyAction = 'larger' | 'smaller' | 'reset'

const FONT_KEY_ACTIONS: Record<string, CodeFontKeyAction> = {
  '=': 'larger',
  '+': 'larger',
  '-': 'smaller',
  '0': 'reset'
}

/**
 * The text size change a key press asks for. Only Cmd or Ctrl with = + - or 0.
 * @param event - the key press
 * @returns larger, smaller or reset, or null when it is not a text size key
 */
export const readCodeFontKeyAction = (event: StrudelShortcutKeyEvent): CodeFontKeyAction | null =>
  (event.ctrlKey || event.metaKey) && !event.altKey ? (FONT_KEY_ACTIONS[event.key] ?? null) : null
