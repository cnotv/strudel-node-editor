import { STRUDEL_RECENT_SONGS_MAX } from './config'

/**
 * Puts a song at the front of the recent list, once, and keeps the list short.
 * @param recentIds - the recent songs' ids, newest first
 * @param songId - the song that was just loaded
 * @returns the new list
 */
export const recordRecentSong = (recentIds: string[], songId: string): string[] =>
  [songId, ...recentIds.filter((recentId) => recentId !== songId)].slice(
    0,
    STRUDEL_RECENT_SONGS_MAX
  )

/**
 * The recent list as it was stored, which anyone could have edited.
 * @param storedText - the stored JSON, or null when nothing is stored
 * @returns the ids it holds, or none when it is missing or not a list of text
 */
export const readStoredRecentSongs = (storedText: string | null): string[] => {
  try {
    const parsed: unknown = JSON.parse(storedText ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === 'string')
      : []
  } catch {
    return []
  }
}
