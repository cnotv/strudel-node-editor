import { computed, ref } from 'vue'
import type { ComputedRef, Ref, StyleValue } from 'vue'
import { STRUDEL_SHEET_TAP_SLOP } from './config'
import { otherSheetSnap, settleSheet, shareAfterDrag, sheetShareOf } from './sheetSnap'
import type { StrudelSheetDrag, StrudelSheetSnap } from './types'

type SheetDrag = {
  sheetSnap: Ref<StrudelSheetSnap>
  /** The sheet's height while a finger holds it, or null when it is resting. */
  isDragging: ComputedRef<boolean>
  sheetStyle: ComputedRef<StyleValue>
  onGrabberDown: (event: PointerEvent) => void
  onGrabberMove: (event: PointerEvent) => void
  onGrabberUp: (event: PointerEvent) => void
  onGrabberCancel: () => void
  /** For the keyboard, which can press the grabber but not drag it. */
  toggleSnap: () => void
}

/**
 * A phone's bottom sheet: dragged by its grabber, it follows the finger, then rests at the half
 * or full stop, or closes when pulled low. A tap on the grabber swaps the stops.
 * @param closeSheet - called when a drag ends low enough to close the sheet
 * @returns the stop, the height style and the handlers for the grabber
 */
export const useSheetDrag = (closeSheet: () => void): SheetDrag => {
  const sheetSnap = ref<StrudelSheetSnap>('half')
  const dragShare = ref<number | null>(null)
  const drag = ref<StrudelSheetDrag | null>(null)

  const sheetStyle = computed<StyleValue>(() => ({
    '--strudel-sheet-height': `${(dragShare.value ?? sheetShareOf(sheetSnap.value)) * 100}dvh`
  }))

  const onGrabberDown = (event: PointerEvent): void => {
    drag.value = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startShare: sheetShareOf(sheetSnap.value),
      hasMoved: false
    }
    ;(event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId)
  }

  const onGrabberMove = (event: PointerEvent): void => {
    const current = drag.value
    if (current === null || current.pointerId !== event.pointerId) {
      return
    }
    const hasMoved =
      current.hasMoved || Math.abs(event.clientY - current.startY) > STRUDEL_SHEET_TAP_SLOP
    drag.value = { ...current, hasMoved }
    if (hasMoved) {
      dragShare.value = shareAfterDrag(
        current.startShare,
        current.startY,
        event.clientY,
        window.innerHeight
      )
    }
  }

  const toggleSnap = (): void => {
    sheetSnap.value = otherSheetSnap(sheetSnap.value)
  }

  const onGrabberUp = (event: PointerEvent): void => {
    const current = drag.value
    if (current === null || current.pointerId !== event.pointerId) {
      return
    }
    drag.value = null
    if (!current.hasMoved || dragShare.value === null) {
      toggleSnap()
      return
    }
    const settled = settleSheet(dragShare.value)
    dragShare.value = null
    if (settled === 'closed') {
      closeSheet()
    } else {
      sheetSnap.value = settled
    }
  }

  const onGrabberCancel = (): void => {
    drag.value = null
    dragShare.value = null
  }

  return {
    sheetSnap,
    isDragging: computed(() => dragShare.value !== null),
    sheetStyle,
    onGrabberDown,
    onGrabberMove,
    onGrabberUp,
    onGrabberCancel,
    toggleSnap
  }
}
