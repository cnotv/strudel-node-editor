import {
  STRUDEL_SHEET_CLOSE_SHARE,
  STRUDEL_SHEET_FULL_SHARE,
  STRUDEL_SHEET_HALF_SHARE
} from './config'
import type { StrudelSheetSnap } from './types'

/**
 * How tall a stop of the sheet is.
 * @param snap - the stop
 * @returns its share of the screen's height
 */
export const sheetShareOf = (snap: StrudelSheetSnap): number =>
  snap === 'full' ? STRUDEL_SHEET_FULL_SHARE : STRUDEL_SHEET_HALF_SHARE

/**
 * The height a dragged sheet follows the finger to, never taller than its top stop.
 * @param startShare - the sheet's share of the screen when the finger landed
 * @param startY - where the finger landed, in pixels from the top
 * @param currentY - where it is now
 * @param viewportHeight - the screen's height in pixels
 * @returns the sheet's share of the screen, from 0 to the full stop
 */
export const shareAfterDrag = (
  startShare: number,
  startY: number,
  currentY: number,
  viewportHeight: number
): number =>
  Math.min(STRUDEL_SHEET_FULL_SHARE, Math.max(0, startShare + (startY - currentY) / viewportHeight))

/**
 * Where a released sheet comes to rest: closed when it was pulled low, else the nearer stop.
 * @param share - the sheet's share of the screen when the finger lifted
 * @returns a stop, or 'closed'
 */
export const settleSheet = (share: number): StrudelSheetSnap | 'closed' => {
  if (share < STRUDEL_SHEET_CLOSE_SHARE) {
    return 'closed'
  }
  return share > (STRUDEL_SHEET_HALF_SHARE + STRUDEL_SHEET_FULL_SHARE) / 2 ? 'full' : 'half'
}

/**
 * The other stop, for a tap on the grabber.
 * @param snap - the stop the sheet is at
 * @returns the other one
 */
export const otherSheetSnap = (snap: StrudelSheetSnap): StrudelSheetSnap =>
  snap === 'full' ? 'half' : 'full'
