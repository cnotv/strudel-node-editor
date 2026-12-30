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

/**
 * The song before or after one in the library's order, wrapping at both ends.
 * @param songIds - every song's id, in the order the Songs panel lists them
 * @param currentId - the song that is loaded
 * @param step - -1 for the previous song, 1 for the next
 * @returns the neighbour's id, or null when there is nowhere else to go
 */
export const neighbourSongId = (
  songIds: string[],
  currentId: string,
  step: -1 | 1
): string | null => {
  const currentIndex = songIds.indexOf(currentId)
  if (songIds.length < 2) {
    return null
  }
  const fromIndex = currentIndex === -1 ? (step === 1 ? -1 : 0) : currentIndex
  return songIds[(fromIndex + step + songIds.length) % songIds.length]
}
