import { countLogLevels } from './consoleFilter'
import { STRUDEL_RAIL_BADGE_MAX } from './config'
import type { StrudelLogEntry, StrudelRailBadge, StrudelRailBadges } from './types'

const buildBadge = (count: number, noun: string): StrudelRailBadge | null =>
  count > 0
    ? {
        text: count > STRUDEL_RAIL_BADGE_MAX ? `${STRUDEL_RAIL_BADGE_MAX}+` : String(count),
        description: `${count} ${noun}${count === 1 ? '' : 's'}`
      }
    : null

/**
 * The small counts shown on the left rail: errors waiting in the console and what the hints tab
 * suggests. A tab with nothing to report has no badge at all.
 * @param logEntries - everything the console holds
 * @param hintCount - how many hints the hints tab offers for the current code
 * @returns a badge per tab that has something to show
 */
export const readRailBadges = (
  logEntries: StrudelLogEntry[],
  hintCount: number
): StrudelRailBadges => {
  const consoleBadge = buildBadge(countLogLevels(logEntries).error, 'error')
  const hintsBadge = buildBadge(hintCount, 'hint')
  return {
    ...(consoleBadge ? { console: consoleBadge } : {}),
    ...(hintsBadge ? { hints: hintsBadge } : {})
  }
}
