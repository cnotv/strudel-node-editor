import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import { readStorage, writeStorage } from '../utils/storage'
import { STRUDEL_RECENT_SONGS_STORAGE_KEY } from './config'
import { readStoredRecentSongs, recordRecentSong } from './songSwitcher'

/**
 * The songs loaded lately, newest first, kept in this browser for the top bar's switcher.
 * @param loadedSongId - the id of the song loaded now; each change is recorded
 * @returns the recent ids
 */
export const useRecentSongs = (loadedSongId: Ref<string>): Ref<string[]> => {
  const recentIds = ref(readStoredRecentSongs(readStorage(STRUDEL_RECENT_SONGS_STORAGE_KEY)))
  watch(
    loadedSongId,
    (songId) => {
      if (songId !== '') {
        recentIds.value = recordRecentSong(recentIds.value, songId)
        writeStorage(STRUDEL_RECENT_SONGS_STORAGE_KEY, JSON.stringify(recentIds.value))
      }
    },
    { immediate: true }
  )
  return recentIds
}
