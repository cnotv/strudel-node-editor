import type { StrudelLoopRegion } from '../types'

/**
 * The loop a drag across the timeline makes: whole bars, from the bar the drag began in to the
 * bar it ended in, whichever way it went, and never shorter than one bar.
 * @param dragStartFraction - where the drag began, 0 at the first bar and 1 at the end
 * @param dragEndFraction - where it ended, in the same terms
 * @param timelineBars - how many bars the timeline has
 * @returns the bars to loop, counted from 0, the end being the bar after the last one played
 */
export const loopRegionFromDrag = (
  dragStartFraction: number,
  dragEndFraction: number,
  timelineBars: number
): StrudelLoopRegion => {
  const toBar = (fraction: number): number =>
    Math.min(timelineBars - 1, Math.max(0, Math.floor(fraction * timelineBars)))
  const firstBar = Math.min(toBar(dragStartFraction), toBar(dragEndFraction))
  const lastBar = Math.max(toBar(dragStartFraction), toBar(dragEndFraction))
  return { start: firstBar, end: lastBar + 1 }
}

/**
 * Whether a loop region still fits a timeline, which shrinks when the code changes.
 * @param region - the region, or null for none
 * @param timelineBars - how many bars the timeline has now
 * @returns the region when it fits, otherwise null
 */
export const keepRegionWithin = (
  region: StrudelLoopRegion | null,
  timelineBars: number
): StrudelLoopRegion | null =>
  region !== null && region.end <= timelineBars && region.end - region.start < timelineBars
    ? region
    : null

/**
 * Where playback has to jump to stay inside the region.
 * @param region - the region being looped
 * @param songCycle - where playback is inside the song, in cycles
 * @returns the cycle to jump to, or null when playback is already inside
 */
export const regionJumpTarget = (region: StrudelLoopRegion, songCycle: number): number | null =>
  songCycle >= region.start && songCycle < region.end ? null : region.start

/**
 * A label for the region, counting bars from 1 as the ruler does.
 * @param region - the region
 * @returns for example "Bars 3 to 6", or "Bar 3" for a single bar
 */
export const describeLoopRegion = (region: StrudelLoopRegion): string =>
  region.end - region.start === 1
    ? `Bar ${region.start + 1}`
    : `Bars ${region.start + 1} to ${region.end}`
