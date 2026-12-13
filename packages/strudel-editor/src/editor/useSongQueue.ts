import { ref, shallowRef } from 'vue'
import type { StrudelExample } from './types'

type SongQueueOptions = {
  findPattern: (patternId: string) => StrudelExample | undefined
  stopPattern: () => Promise<void>
  loadListedPattern: (pattern: StrudelExample) => boolean
  playPattern: () => Promise<void>
  /** Whether the queue starts over after its last song. */
  isLooping: () => boolean
  /** Told the id of each queued pattern as it takes over. */
  onAdvance?: (patternId: string) => void
}

/**
 * The playlist that takes over from the song on screen. Songs stay in it once played, and it is
 * kept for the visit only.
 * @param options - the editor's loading and playback actions
 * @returns the queue and the actions that fill and drain it
 */
export const useSongQueue = (options: SongQueueOptions) => {
  const queuedPatterns = shallowRef<StrudelExample[]>([])
  /** The entry playing or last played; -1 before the queue starts. */
  const queuePosition = ref(-1)

  const queuePattern = (patternId: string): void => {
    const pattern = options.findPattern(patternId)
    if (pattern !== undefined) {
      queuedPatterns.value = [...queuedPatterns.value, pattern]
    }
  }

  const removeQueuedPattern = (queueIndex: number): void => {
    queuedPatterns.value = queuedPatterns.value.filter((_, index) => index !== queueIndex)
    if (queueIndex <= queuePosition.value) {
      queuePosition.value -= 1
    }
  }

  // Stopped before loading, so the same song queued twice starts over from its first bar.
  const playAt = async (queueIndex: number): Promise<void> => {
    await options.stopPattern()
    const pattern = queuedPatterns.value[queueIndex]
    if (pattern !== undefined) {
      queuePosition.value = queueIndex
      options.loadListedPattern(pattern)
      options.onAdvance?.(pattern.id)
      await options.playPattern()
    }
  }

  // Wraps at both ends; going back before the queue has started lands on its last song.
  const skipSong = (step: -1 | 1): Promise<void> => {
    const songCount = queuedPatterns.value.length
    const from = queuePosition.value < 0 && step === -1 ? 0 : queuePosition.value
    return playAt((from + step + songCount) % songCount)
  }

  const endSong = (): Promise<void> =>
    options.isLooping() || queuePosition.value + 1 < queuedPatterns.value.length
      ? skipSong(1)
      : options.stopPattern()

  // A looping queue of the one song already playing is left to loop without a restart.
  const hasNextSong = (): boolean =>
    queuedPatterns.value.length > 1 ||
    (queuedPatterns.value.length === 1 && queuePosition.value !== 0)

  return {
    queuedPatterns,
    queuePosition,
    queuePattern,
    removeQueuedPattern,
    playAt,
    endSong,
    skipSong,
    hasNextSong
  }
}
