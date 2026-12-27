import {
  SECONDS_PER_MINUTE,
  STRUDEL_DRAWER_MAX_WIDTH,
  STRUDEL_DRAWER_MIN_WIDTH,
  STRUDEL_DRAWER_WIDE_VIEWPORT_SHARE
} from './config'

/**
 * Keeps a dragged side panel wide enough to read and narrow enough to leave the editor room.
 * @param requestedWidth - the width asked for, in pixels
 * @param viewportWidth - how wide the window is, in pixels
 * @returns the width to use, between the minimum and the smaller of the maximum and a share of the window
 */
export const clampDrawerWidth = (requestedWidth: number, viewportWidth: number): number =>
  Math.round(
    Math.min(
      Math.max(requestedWidth, STRUDEL_DRAWER_MIN_WIDTH),
      Math.max(
        STRUDEL_DRAWER_MIN_WIDTH,
        Math.min(STRUDEL_DRAWER_MAX_WIDTH, viewportWidth * STRUDEL_DRAWER_WIDE_VIEWPORT_SHARE)
      )
    )
  )

/**
 * The tempo the top bar shows, in beats per minute.
 * @param cyclesPerSecond - how fast the pattern runs
 * @param beatsPerCycle - beats in one cycle
 * @returns beats per minute, rounded
 */
export const readBeatsPerMinute = (cyclesPerSecond: number, beatsPerCycle: number): number =>
  Math.round(cyclesPerSecond * SECONDS_PER_MINUTE * beatsPerCycle)
