import { readonly, ref } from 'vue'
import { STRUDEL_TOAST_DURATION_MS } from './config'
import type { StrudelToast, StrudelToastRequest } from './types'

const toastList = ref<StrudelToast[]>([])
const toastIdCounter = { current: 0 }

/**
 * The one stack of toasts the editor shows: short notices such as Saved or Exported, each
 * optionally with a single action like Undo. One shared stack so every panel reports the same way.
 * @returns the toasts on screen, and the actions that add and dismiss them
 */
export const useToasts = (): {
  toasts: Readonly<typeof toastList>
  showToast: (request: StrudelToastRequest) => number
  dismissToast: (toastId: number) => void
  runToastAction: (toastId: number) => void
} => {
  const dismissToast = (toastId: number): void => {
    toastList.value = toastList.value.filter((toast) => toast.id !== toastId)
  }

  const showToast = ({ durationMilliseconds, ...toastContent }: StrudelToastRequest): number => {
    toastIdCounter.current += 1
    const toastId = toastIdCounter.current
    toastList.value = [...toastList.value, { id: toastId, ...toastContent }]
    setTimeout(() => dismissToast(toastId), durationMilliseconds ?? STRUDEL_TOAST_DURATION_MS)
    return toastId
  }

  const runToastAction = (toastId: number): void => {
    toastList.value.find((toast) => toast.id === toastId)?.onAction?.()
    dismissToast(toastId)
  }

  return { toasts: readonly(toastList), showToast, dismissToast, runToastAction }
}
