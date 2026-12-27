import { computed } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type { StrudelCurrentSong, StrudelExample } from './types'

/**
 * The song the top bar names: the listed song that was loaded, and whether the code has been
 * changed since.
 * @param loadedSong - the song, example or saved pattern last loaded, if any
 * @param patternCode - the code on screen now
 * @returns its name and whether it was edited, or null when nothing listed was loaded
 */
export const readCurrentSong = (
  loadedSong: StrudelExample | undefined,
  patternCode: string
): StrudelCurrentSong | null =>
  loadedSong === undefined
    ? null
    : { name: loadedSong.label, isEdited: loadedSong.code.trim() !== patternCode.trim() }

/**
 * The loaded song, kept up to date as songs load and the code changes.
 * @param loadedSongId - the id of the song, example or saved pattern last loaded
 * @param patternCode - the code on screen
 * @param findListedPattern - looks a listed pattern up by its id
 * @returns the song and whether it was edited, or null when none is listed
 */
export const useCurrentSong = (
  loadedSongId: Ref<string>,
  patternCode: Ref<string>,
  findListedPattern: (patternId: string) => StrudelExample | undefined
): ComputedRef<StrudelCurrentSong | null> =>
  computed(() => readCurrentSong(findListedPattern(loadedSongId.value), patternCode.value))
