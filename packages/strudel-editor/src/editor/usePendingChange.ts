import { ref } from 'vue'
import type { Ref } from 'vue'
import { readStorage, writeStorage } from '../utils/storage'
import { STRUDEL_REVIEW_EDITS_STORAGE_KEY } from './config'
import type { StrudelPendingChange } from './types'

type PendingChange = {
  /** The rewrite waiting for a decision, or null when nothing is. */
  pendingChange: Ref<StrudelPendingChange | null>
  isReviewingEdits: Ref<boolean>
  toggleReviewingEdits: () => void
  /** Puts a rewrite of the code in front of the player, or applies it at once when review is off. */
  proposeChange: (title: string, afterCode: string) => void
  applyPendingChange: () => void
  discardPendingChange: () => void
}

/**
 * Lets an edit the player did not type, from Compose or a hint, wait to be looked at first.
 * @param readCode - reads the code on screen
 * @param writeCode - replaces the code on screen
 * @returns the waiting rewrite and the actions that decide it
 */
export const usePendingChange = (
  readCode: () => string,
  writeCode: (nextCode: string) => void
): PendingChange => {
  const pendingChange = ref<StrudelPendingChange | null>(null)
  const isReviewingEdits = ref(readStorage(STRUDEL_REVIEW_EDITS_STORAGE_KEY) !== 'off')

  const toggleReviewingEdits = (): void => {
    isReviewingEdits.value = !isReviewingEdits.value
    writeStorage(STRUDEL_REVIEW_EDITS_STORAGE_KEY, isReviewingEdits.value ? 'on' : 'off')
  }

  const proposeChange = (title: string, afterCode: string): void => {
    const beforeCode = readCode()
    if (!isReviewingEdits.value || beforeCode === afterCode) {
      writeCode(afterCode)
      return
    }
    pendingChange.value = { title, beforeCode, afterCode }
  }

  const applyPendingChange = (): void => {
    if (pendingChange.value !== null) {
      writeCode(pendingChange.value.afterCode)
      pendingChange.value = null
    }
  }

  const discardPendingChange = (): void => {
    pendingChange.value = null
  }

  return {
    pendingChange,
    isReviewingEdits,
    toggleReviewingEdits,
    proposeChange,
    applyPendingChange,
    discardPendingChange
  }
}
