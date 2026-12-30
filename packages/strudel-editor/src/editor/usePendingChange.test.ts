import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STRUDEL_REVIEW_EDITS_STORAGE_KEY } from './config'
import { usePendingChange } from './usePendingChange'

const setUp = () => {
  const writeCode = vi.fn()
  const pending = usePendingChange(() => 'old', writeCode)
  return { writeCode, ...pending }
}

describe('usePendingChange', () => {
  beforeEach(() => localStorage.clear())

  it('holds a rewrite for review and leaves the code alone until it is applied', () => {
    // Arrange
    const { writeCode, proposeChange, pendingChange, applyPendingChange } = setUp()

    // Act
    proposeChange('Hint', 'new')
    const heldBeforeApply = pendingChange.value
    const writtenBeforeApply = writeCode.mock.calls.length
    applyPendingChange()

    // Assert
    expect(heldBeforeApply).toEqual({ title: 'Hint', beforeCode: 'old', afterCode: 'new' })
    expect(writtenBeforeApply).toBe(0)
    expect(writeCode).toHaveBeenCalledWith('new')
    expect(pendingChange.value).toBeNull()
  })

  it('throws a discarded rewrite away without touching the code', () => {
    // Arrange
    const { writeCode, proposeChange, pendingChange, discardPendingChange } = setUp()
    proposeChange('Compose', 'new')

    // Act
    discardPendingChange()

    // Assert
    expect(pendingChange.value).toBeNull()
    expect(writeCode).not.toHaveBeenCalled()
  })

  it('writes at once when review is off, and remembers that choice', () => {
    // Arrange
    const { writeCode, proposeChange, pendingChange, toggleReviewingEdits } = setUp()
    toggleReviewingEdits()

    // Act
    proposeChange('Hint', 'new')

    // Assert
    expect(writeCode).toHaveBeenCalledWith('new')
    expect(pendingChange.value).toBeNull()
    expect(localStorage.getItem(STRUDEL_REVIEW_EDITS_STORAGE_KEY)).toBe('off')
  })

  it('starts with review off when it was left off', () => {
    // Arrange
    localStorage.setItem(STRUDEL_REVIEW_EDITS_STORAGE_KEY, 'off')

    // Act
    const { isReviewingEdits } = setUp()

    // Assert
    expect(isReviewingEdits.value).toBe(false)
  })

  it('does not ask about a rewrite that changes nothing', () => {
    // Arrange
    const { writeCode, proposeChange, pendingChange } = setUp()

    // Act
    proposeChange('Hint', 'old')

    // Assert
    expect(pendingChange.value).toBeNull()
    expect(writeCode).toHaveBeenCalledWith('old')
  })
})
