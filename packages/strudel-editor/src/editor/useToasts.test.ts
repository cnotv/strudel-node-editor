import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STRUDEL_TOAST_DURATION_MS } from './config'
import { useToasts } from './useToasts'

describe('useToasts', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    const { toasts, dismissToast } = useToasts()
    toasts.value.forEach(({ id }) => dismissToast(id))
    vi.useRealTimers()
  })

  it('stacks toasts in the order they were shown', () => {
    // Arrange
    const { toasts, showToast } = useToasts()

    // Act
    showToast({ message: 'Saved A' })
    showToast({ message: 'Saved B' })

    // Assert
    expect(toasts.value.map(({ message }) => message)).toEqual(['Saved A', 'Saved B'])
  })

  it('fades a toast after the default time', () => {
    // Arrange
    const { toasts, showToast } = useToasts()
    showToast({ message: 'Saved A' })

    // Act
    vi.advanceTimersByTime(STRUDEL_TOAST_DURATION_MS)

    // Assert
    expect(toasts.value).toEqual([])
  })

  it('keeps a toast for the time it asks for', () => {
    // Arrange
    const { toasts, showToast } = useToasts()
    showToast({ message: 'Slow', durationMilliseconds: 10_000 })

    // Act
    vi.advanceTimersByTime(STRUDEL_TOAST_DURATION_MS)

    // Assert
    expect(toasts.value).toHaveLength(1)
  })

  it('runs the action once and dismisses the toast', () => {
    // Arrange
    const { toasts, showToast, runToastAction } = useToasts()
    const onAction = vi.fn()
    const toastId = showToast({ message: 'Saved A', actionLabel: 'Undo', onAction })

    // Act
    runToastAction(toastId)
    runToastAction(toastId)

    // Assert
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(toasts.value).toEqual([])
  })

  it('dismisses only the toast asked for', () => {
    // Arrange
    const { toasts, showToast, dismissToast } = useToasts()
    const firstId = showToast({ message: 'First' })
    showToast({ message: 'Second' })

    // Act
    dismissToast(firstId)

    // Assert
    expect(toasts.value.map(({ message }) => message)).toEqual(['Second'])
  })
})
