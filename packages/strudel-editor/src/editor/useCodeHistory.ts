import { computed, onScopeDispose, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { STRUDEL_HISTORY_LIMIT, STRUDEL_HISTORY_SETTLE_MS } from './config'

type CodeHistory = {
  canUndo: ComputedRef<boolean>
  canRedo: ComputedRef<boolean>
  undo: () => void
  redo: () => void
}

const keepLatest = (entries: string[]): string[] => entries.slice(-STRUDEL_HISTORY_LIMIT)

/**
 * One undo and redo history for the song code, whoever changes it: typing, an AI answer, a
 * loaded song or a transcription. A burst of typing settles into one step, and the history
 * keeps the last `STRUDEL_HISTORY_LIMIT` steps. It replaces the code editor's own history so
 * there is a single one to step through.
 * @param code - the song code the editor shows
 * @returns what can be undone or redone, and the two actions
 */
export const useCodeHistory = (code: Ref<string>): CodeHistory => {
  const past = ref<string[]>([])
  const future = ref<string[]>([])
  // The code as of the last recorded step; undo and redo set it before writing the code, so
  // the watcher sees no change to record.
  const recordedCode = ref(code.value)
  const settleTimer = ref<ReturnType<typeof setTimeout> | null>(null)

  const cancelSettle = (): void => {
    if (settleTimer.value !== null) {
      clearTimeout(settleTimer.value)
      settleTimer.value = null
    }
  }

  const record = (): void => {
    cancelSettle()
    if (code.value === recordedCode.value) {
      return
    }
    past.value = keepLatest([...past.value, recordedCode.value])
    future.value = []
    recordedCode.value = code.value
  }

  watch(code, () => {
    cancelSettle()
    if (code.value !== recordedCode.value) {
      settleTimer.value = setTimeout(record, STRUDEL_HISTORY_SETTLE_MS)
    }
  })
  onScopeDispose(cancelSettle)

  const moveTo = (nextCode: string): void => {
    recordedCode.value = nextCode
    code.value = nextCode
  }

  const undo = (): void => {
    record()
    const previousCode = past.value.at(-1)
    if (previousCode === undefined) {
      return
    }
    future.value = [recordedCode.value, ...future.value].slice(0, STRUDEL_HISTORY_LIMIT)
    past.value = past.value.slice(0, -1)
    moveTo(previousCode)
  }

  const redo = (): void => {
    record()
    const [nextCode, ...rest] = future.value
    if (nextCode === undefined) {
      return
    }
    past.value = keepLatest([...past.value, recordedCode.value])
    future.value = rest
    moveTo(nextCode)
  }

  return {
    canUndo: computed(() => past.value.length > 0),
    canRedo: computed(() => future.value.length > 0),
    undo,
    redo
  }
}
