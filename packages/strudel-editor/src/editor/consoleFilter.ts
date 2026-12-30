import type { StrudelLogEntry, StrudelLogLevel } from './types'

/**
 * The console lines a reader asked to see.
 * @param logEntries - every line logged so far
 * @param hiddenLevels - the levels the reader switched off
 * @param searchText - text a line must contain, in any case; blank shows every line
 * @returns the lines whose level is on and that contain the text, in the order they were logged
 */
export const filterLogEntries = (
  logEntries: StrudelLogEntry[],
  hiddenLevels: StrudelLogLevel[],
  searchText: string
): StrudelLogEntry[] => {
  const needle = searchText.trim().toLowerCase()
  return logEntries.filter(
    ({ level, message }) =>
      !hiddenLevels.includes(level) && (needle === '' || message.toLowerCase().includes(needle))
  )
}

/**
 * How many lines each level holds, so a chip can say how much it would show.
 * @param logEntries - every line logged so far
 * @returns the count for each level
 */
export const countLogLevels = (logEntries: StrudelLogEntry[]): Record<StrudelLogLevel, number> => ({
  info: logEntries.filter(({ level }) => level === 'info').length,
  warn: logEntries.filter(({ level }) => level === 'warn').length,
  error: logEntries.filter(({ level }) => level === 'error').length
})
