import { shallowRef } from 'vue'
import type { StrudelExample } from './types'

type SongQueueOptions = {
  findPattern: (patternId: string) => StrudelExample | undefined
  stopPattern: () => Promise<void>
  loadListedPattern: (pattern: StrudelExample) => boolean
  playPattern: () => Promise<void>
  /** Told the id of each queued pattern as it takes over. */
  onAdvance?: (patternId: string) => void
}

/**
 * The songs waiting to play after the one on screen. Kept for the visit only.
 * @param options - the editor's loading and playback actions
 * @returns the queue and the actions that fill and drain it
 */
export const useSongQueue = (options: SongQueueOptions) => {
  const queuedPatterns = shallowRef<StrudelExample[]>([])

  const queuePattern = (patternId: string): void => {
    const pattern = options.findPattern(patternId)
    if (pattern !== undefined) {
      queuedPatterns.value = [...queuedPatterns.value, pattern]
    }
  }

  const removeQueuedPattern = (queueIndex: number): void => {
    queuedPatterns.value = queuedPatterns.value.filter((_, index) => index !== queueIndex)
  }

  // Stopped before loading, so the same song queued twice starts over from its first bar.
  const endSong = async (): Promise<void> => {
    await options.stopPattern()
    const [nextPattern] = queuedPatterns.value
    removeQueuedPattern(0)
    if (nextPattern !== undefined) {
      options.loadListedPattern(nextPattern)
      options.onAdvance?.(nextPattern.id)
      await options.playPattern()
    }
  }

  return { queuedPatterns, queuePattern, removeQueuedPattern, endSong }
}
