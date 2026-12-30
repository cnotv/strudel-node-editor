import { computed, ref } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { readStorage, writeStorage } from '../utils/storage'
import { STRUDEL_SECTION_MARKERS_STORAGE_KEY } from './config'
import {
  addSectionMarker,
  readStoredSectionMarkers,
  removeSectionMarker
} from './timeline/sectionMarkers'
import type { StrudelSectionMarker } from './types'

type SectionMarkers = {
  /** The loaded song's markers, in bar order. */
  markers: ComputedRef<StrudelSectionMarker[]>
  addMarker: (bar: number, name: string) => void
  removeMarker: (bar: number) => void
}

/**
 * The sections a player has named on the loaded song's timeline, kept per song in this browser.
 * @param loadedSongId - the id of the song loaded now
 * @returns that song's markers and the actions that change them
 */
export const useSectionMarkers = (loadedSongId: Ref<string>): SectionMarkers => {
  const markersBySong = ref(
    readStoredSectionMarkers(readStorage(STRUDEL_SECTION_MARKERS_STORAGE_KEY))
  )

  const markers = computed(() => markersBySong.value[loadedSongId.value] ?? [])

  const store = (songMarkers: StrudelSectionMarker[]): void => {
    markersBySong.value = { ...markersBySong.value, [loadedSongId.value]: songMarkers }
    writeStorage(STRUDEL_SECTION_MARKERS_STORAGE_KEY, JSON.stringify(markersBySong.value))
  }

  return {
    markers,
    addMarker: (bar, name) => store(addSectionMarker(markers.value, bar, name)),
    removeMarker: (bar) => store(removeSectionMarker(markers.value, bar))
  }
}
