import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSheetDrag } from './useSheetDrag'

const fingerAt = (clientY: number, pointerId = 1): PointerEvent =>
  Object.assign(new Event('pointer'), { clientY, pointerId }) as PointerEvent

const heightOf = (style: unknown): string =>
  String((style as Record<string, string>)['--strudel-sheet-height'])

describe('useSheetDrag', () => {
  beforeEach(() => {
    vi.stubGlobal('innerHeight', 1000)
  })

  it('rests at half the screen to begin with', () => {
    // Act
    const { sheetSnap, sheetStyle } = useSheetDrag(vi.fn())

    // Assert
    expect(sheetSnap.value).toBe('half')
    expect(heightOf(sheetStyle.value)).toBe('50dvh')
  })

  it('swaps between the half and full stops on a tap', () => {
    // Arrange
    const { sheetSnap, onGrabberDown, onGrabberUp } = useSheetDrag(vi.fn())

    // Act
    onGrabberDown(fingerAt(500))
    onGrabberUp(fingerAt(500))
    const afterOneTap = sheetSnap.value
    onGrabberDown(fingerAt(500))
    onGrabberUp(fingerAt(502))

    // Assert
    expect(afterOneTap).toBe('full')
    expect(sheetSnap.value).toBe('half')
  })

  it('follows the finger while it drags', () => {
    // Arrange
    const { sheetStyle, isDragging, onGrabberDown, onGrabberMove } = useSheetDrag(vi.fn())

    // Act
    onGrabberDown(fingerAt(500))
    onGrabberMove(fingerAt(400))

    // Assert
    expect(isDragging.value).toBe(true)
    expect(heightOf(sheetStyle.value)).toBe('60dvh')
  })

  it('settles on the full stop when dragged high and on half when dragged a little', () => {
    // Arrange
    const high = useSheetDrag(vi.fn())
    const little = useSheetDrag(vi.fn())

    // Act
    high.onGrabberDown(fingerAt(500))
    high.onGrabberMove(fingerAt(250))
    high.onGrabberUp(fingerAt(250))
    little.onGrabberDown(fingerAt(500))
    little.onGrabberMove(fingerAt(540))
    little.onGrabberUp(fingerAt(540))

    // Assert
    expect(high.sheetSnap.value).toBe('full')
    expect(high.isDragging.value).toBe(false)
    expect(little.sheetSnap.value).toBe('half')
  })

  it('closes the sheet when it is swiped down low', () => {
    // Arrange
    const closeSheet = vi.fn()
    const { onGrabberDown, onGrabberMove, onGrabberUp } = useSheetDrag(closeSheet)

    // Act
    onGrabberDown(fingerAt(500))
    onGrabberMove(fingerAt(800))
    onGrabberUp(fingerAt(800))

    // Assert
    expect(closeSheet).toHaveBeenCalledTimes(1)
  })

  it('ignores another finger and lets a cancelled drag go back to rest', () => {
    // Arrange
    const closeSheet = vi.fn()
    const { sheetSnap, isDragging, onGrabberDown, onGrabberMove, onGrabberUp, onGrabberCancel } =
      useSheetDrag(closeSheet)

    // Act
    onGrabberDown(fingerAt(500, 1))
    onGrabberMove(fingerAt(900, 2))
    onGrabberUp(fingerAt(900, 2))
    const draggingAfterOtherFinger = isDragging.value
    onGrabberMove(fingerAt(300, 1))
    onGrabberCancel()

    // Assert
    expect(draggingAfterOtherFinger).toBe(false)
    expect(isDragging.value).toBe(false)
    expect(closeSheet).not.toHaveBeenCalled()
    expect(sheetSnap.value).toBe('half')
  })

  it('swaps the stops from the keyboard', () => {
    // Arrange
    const { sheetSnap, toggleSnap } = useSheetDrag(vi.fn())

    // Act
    toggleSnap()

    // Assert
    expect(sheetSnap.value).toBe('full')
  })
})
