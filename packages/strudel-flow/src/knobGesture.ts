import { ref, type Ref } from 'vue'

const DRAG_SPAN_IN_PIXELS = 160
const FINE_DRAG_RATIO = 0.1

type KnobRange = { min: number; max: number; step: number }

type FineDragInput = KnobRange & {
  startValue: number
  deltaPixels: number
}

type FineDragStart = { startPointerX: number; startValue: number }

type KnobGestureOptions = {
  readRange: () => KnobRange
  readValue: () => number
  readDefaultValue: () => number | undefined
  applyValue: (value: number) => void
}

type KnobGestureListeners = {
  pointerdown: (event: MouseEvent) => void
  pointermove: (event: MouseEvent) => void
  pointerup: () => void
  pointercancel: () => void
  dblclick: () => void
}

const roundAwayFloatNoise = (value: number): number => Number(value.toFixed(6))

const snapToStep = ({ min, max, step }: KnobRange, value: number): number => {
  const snapped = step > 0 ? min + Math.round((value - min) / step) * step : value
  return roundAwayFloatNoise(Math.min(max, Math.max(min, snapped)))
}

/**
 * The value a Shift-drag lands on. A full knob sweep takes ten times the distance of a normal
 * drag, so a hand can place a cutoff or a gain exactly without leaving the knob.
 * @param input - the range, the value the drag began at and how far the pointer has moved
 * @returns the value, snapped to the knob's step and kept inside its range
 */
export const fineDragValue = (input: FineDragInput): number => {
  const { startValue, deltaPixels, min, max } = input
  const sweep = (max - min) * FINE_DRAG_RATIO
  return snapToStep(input, startValue + (deltaPixels / DRAG_SPAN_IN_PIXELS) * sweep)
}

const readPointerCaptureTarget = (event: MouseEvent): Element | null =>
  event.currentTarget instanceof Element ? event.currentTarget : null

/**
 * The gestures every dial shares: double-click returns it to its default, Shift-drag moves it
 * in fine steps, and `isDragging` tells the dial to show its value beside the pointer.
 * @param options - how to read the knob's range, value and default, and how to write a value
 * @returns the dragging flag and the listeners to bind on the dial with v-on
 */
export const useKnobGesture = (
  options: KnobGestureOptions
): { isDragging: Ref<boolean>; listeners: KnobGestureListeners } => {
  const isDragging = ref(false)
  const fineDrag = ref<FineDragStart | null>(null)

  const onPointerDown = (event: MouseEvent): void => {
    isDragging.value = true
    if ('pointerId' in event && typeof event.pointerId === 'number') {
      readPointerCaptureTarget(event)?.setPointerCapture?.(event.pointerId)
    }
    if (event.shiftKey) {
      event.preventDefault()
      fineDrag.value = { startPointerX: event.clientX, startValue: options.readValue() }
    }
  }

  const onPointerMove = (event: MouseEvent): void => {
    if (fineDrag.value === null) {
      return
    }
    options.applyValue(
      fineDragValue({
        ...options.readRange(),
        startValue: fineDrag.value.startValue,
        deltaPixels: event.clientX - fineDrag.value.startPointerX
      })
    )
  }

  const onPointerEnd = (): void => {
    isDragging.value = false
    fineDrag.value = null
  }

  const onDoubleClick = (): void => {
    const defaultValue = options.readDefaultValue()
    if (defaultValue !== undefined) {
      options.applyValue(defaultValue)
    }
  }

  return {
    isDragging,
    listeners: {
      pointerdown: onPointerDown,
      pointermove: onPointerMove,
      pointerup: onPointerEnd,
      pointercancel: onPointerEnd,
      dblclick: onDoubleClick
    }
  }
}
