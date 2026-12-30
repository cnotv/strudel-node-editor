import { STRUDEL_SECTION_NAME_MAX_LENGTH } from '../config'
import type { StrudelSectionMarker } from '../types'

const isMarker = (value: unknown): value is StrudelSectionMarker =>
  typeof value === 'object' &&
  value !== null &&
  'bar' in value &&
  'name' in value &&
  typeof value.bar === 'number' &&
  Number.isInteger(value.bar) &&
  value.bar >= 0 &&
  typeof value.name === 'string' &&
  value.name.length > 0

/**
 * The markers of every song as they were stored, which anyone could have edited.
 * @param storedText - the stored JSON, or null
 * @returns the markers by song id, leaving out anything that is not a whole bar with a name
 */
export const readStoredSectionMarkers = (
  storedText: string | null
): Record<string, StrudelSectionMarker[]> => {
  try {
    const parsed: unknown = JSON.parse(storedText ?? '{}')
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {}
    }
    return Object.fromEntries(
      Object.entries(parsed).map(([songId, markers]) => [
        songId,
        Array.isArray(markers) ? markers.filter(isMarker) : []
      ])
    )
  } catch {
    return {}
  }
}

/**
 * Puts a named marker at a bar, replacing the one already there, in bar order.
 * @param markers - the song's markers
 * @param bar - the bar the section starts at, counted from 0
 * @param name - what to call it; blank names add nothing and long ones are cut
 * @returns the new markers
 */
export const addSectionMarker = (
  markers: StrudelSectionMarker[],
  bar: number,
  name: string
): StrudelSectionMarker[] => {
  const trimmedName = name.trim().slice(0, STRUDEL_SECTION_NAME_MAX_LENGTH)
  return trimmedName.length === 0
    ? markers
    : [...markers.filter((marker) => marker.bar !== bar), { bar, name: trimmedName }].sort(
        (first, second) => first.bar - second.bar
      )
}

/**
 * Takes the marker at a bar away.
 * @param markers - the song's markers
 * @param bar - the bar of the marker to remove
 * @returns the markers without it
 */
export const removeSectionMarker = (
  markers: StrudelSectionMarker[],
  bar: number
): StrudelSectionMarker[] => markers.filter((marker) => marker.bar !== bar)

/**
 * The markers that fall inside the song, since a song can get shorter after they were made.
 * @param markers - the song's markers
 * @param timelineBars - how many bars the timeline has
 * @returns the markers that start inside it
 */
export const markersWithin = (
  markers: StrudelSectionMarker[],
  timelineBars: number
): StrudelSectionMarker[] => markers.filter((marker) => marker.bar < timelineBars)
