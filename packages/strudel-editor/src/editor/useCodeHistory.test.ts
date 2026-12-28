import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { STRUDEL_HISTORY_LIMIT, STRUDEL_HISTORY_SETTLE_MS } from './config'
import { useCodeHistory } from './useCodeHistory'

const setup = (startCode = 'a') => {
  const code = ref(startCode)
  const history = effectScope().run(() => useCodeHistory(code))
  if (history === undefined) {
    throw new Error('scope did not run')
  }
  const change = async (nextCode: string): Promise<void> => {
    code.value = nextCode
    await nextTick()
    vi.advanceTimersByTime(STRUDEL_HISTORY_SETTLE_MS)
  }
  return { code, history, change }
}

describe('useCodeHistory', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('starts with nothing to undo or redo', () => {
    // Act
    const { history } = setup()

    // Assert
    expect([history.canUndo.value, history.canRedo.value]).toEqual([false, false])
  })

  it('undoes and redoes whole changes', async () => {
    // Arrange
    const { code, history, change } = setup('a')
    await change('b')
    await change('c')

    // Act
    history.undo()
    const afterFirstUndo = code.value
    history.undo()
    const afterSecondUndo = code.value
    history.redo()

    // Assert
    expect([afterFirstUndo, afterSecondUndo, code.value]).toEqual(['b', 'a', 'b'])
  })

  it('merges a burst of typing into one step', async () => {
    // Arrange
    const { code, history } = setup('a')
    code.value = 'ab'
    await nextTick()
    vi.advanceTimersByTime(STRUDEL_HISTORY_SETTLE_MS - 1)
    code.value = 'abc'
    await nextTick()
    vi.advanceTimersByTime(STRUDEL_HISTORY_SETTLE_MS)

    // Act
    history.undo()

    // Assert
    expect(code.value).toBe('a')
    expect(history.canUndo.value).toBe(false)
  })

  it('undoes a change made just before, without waiting for typing to settle', async () => {
    // Arrange
    const { code, history } = setup('a')
    code.value = 'b'
    await nextTick()

    // Act
    history.undo()

    // Assert
    expect(code.value).toBe('a')
    expect(history.canRedo.value).toBe(true)
  })

  it('drops the redo steps when a new change is made after an undo', async () => {
    // Arrange
    const { history, change } = setup('a')
    await change('b')
    history.undo()

    // Act
    await change('c')

    // Assert
    expect(history.canRedo.value).toBe(false)
  })

  it('keeps only the last changes up to the limit', async () => {
    // Arrange
    const { code, history, change } = setup('0')
    await Array.from({ length: STRUDEL_HISTORY_LIMIT + 5 }, (_, index) => `${index + 1}`).reduce(
      (previous, next) => previous.then(() => change(next)),
      Promise.resolve()
    )

    // Act
    Array.from({ length: STRUDEL_HISTORY_LIMIT + 5 }).forEach(() => history.undo())

    // Assert
    expect(code.value).toBe('5')
  })

  it('ignores an undo with nothing to undo', () => {
    // Arrange
    const { code, history } = setup('a')

    // Act
    history.undo()
    history.redo()

    // Assert
    expect(code.value).toBe('a')
  })
})
