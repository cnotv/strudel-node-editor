import { STRUDEL_TEMPO_BANDS } from './config'
import type { StrudelExample, StrudelSongFilters, StrudelTempoBandId } from './types'

const STYLE_IN_LABEL = /\(([^)]+)\)\s*$/
const TEMPO_CALL = /setcpm\(\s*(\d+(?:\.\d+)?)\s*(?:\/\s*(\d+(?:\.\d+)?))?\s*\)/
const BEATS_PER_CYCLE = 4

/**
 * The style a song's name gives in brackets, as in "Late Fusion (jazz funk)".
 * @param label - the song's name
 * @returns the style in lower case, or null when the name gives none
 */
export const readSongStyle = (label: string): string | null =>
  STYLE_IN_LABEL.exec(label)?.[1].trim().toLowerCase() ?? null

/**
 * The tempo a song sets, from its first `setcpm(...)` call: cycles a minute, four beats a cycle.
 * @param code - the song's code
 * @returns the beats a minute, or null when the code sets none
 */
export const readSongTempo = (code: string): number | null => {
  const match = TEMPO_CALL.exec(code)
  if (match === null) {
    return null
  }
  const cyclesPerMinute = Number(match[1]) / Number(match[2] ?? 1)
  return Number.isFinite(cyclesPerMinute) ? Math.round(cyclesPerMinute * BEATS_PER_CYCLE) : null
}

/**
 * Which tempo band a tempo falls in.
 * @param beatsPerMinute - the tempo
 * @returns the band's id
 */
export const readTempoBand = (beatsPerMinute: number): StrudelTempoBandId =>
  [...STRUDEL_TEMPO_BANDS]
    .reverse()
    .find(({ fromBeatsPerMinute }) => beatsPerMinute >= fromBeatsPerMinute)?.id ?? 'slow'

/**
 * Every style the songs name, once each, in alphabetical order.
 * @param songs - the songs to read
 * @returns the styles
 */
export const listSongStyles = (songs: StrudelExample[]): string[] =>
  [...new Set(songs.flatMap(({ label }) => readSongStyle(label) ?? []))].sort((first, second) =>
    first.localeCompare(second)
  )

/**
 * The favourites as they were stored, which anyone could have edited.
 * @param storedText - the stored JSON, or null
 * @returns the song ids, none when it is missing or not a list of text
 */
export const readStoredFavourites = (storedText: string | null): string[] => {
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
 * Adds a song to the favourites, or takes it out when it is there.
 * @param favouriteIds - the favourites now
 * @param songId - the song to flip
 * @returns the new favourites
 */
export const toggleFavourite = (favouriteIds: string[], songId: string): string[] =>
  favouriteIds.includes(songId)
    ? favouriteIds.filter((favouriteId) => favouriteId !== songId)
    : [...favouriteIds, songId]

/**
 * Whether a filter asks for anything.
 * @param filters - the filters
 * @returns true when any of them narrows the list
 */
export const hasActiveFilters = (filters: StrudelSongFilters): boolean =>
  filters.query.trim().length > 0 ||
  filters.style !== '' ||
  filters.tempoBand !== null ||
  filters.favouritesOnly

/**
 * The songs that match every filter that is on.
 * @param songs - the songs to filter
 * @param filters - the search text, style, tempo band and favourites switch
 * @param favouriteIds - the songs marked as favourites
 * @returns the songs that pass, in their order
 */
export const filterSongs = (
  songs: StrudelExample[],
  filters: StrudelSongFilters,
  favouriteIds: string[]
): StrudelExample[] => {
  const query = filters.query.trim().toLowerCase()
  return songs.filter((song) => {
    const tempo = readSongTempo(song.code)
    return (
      (query.length === 0 ||
        song.label.toLowerCase().includes(query) ||
        song.code.toLowerCase().includes(query)) &&
      (filters.style === '' || readSongStyle(song.label) === filters.style) &&
      (filters.tempoBand === null ||
        (tempo !== null && readTempoBand(tempo) === filters.tempoBand)) &&
      (!filters.favouritesOnly || favouriteIds.includes(song.id))
    )
  })
}
