import { describe, expect, it, vi } from 'vitest'
import { resumeOnTap } from './resumeOnTap'

const makeContext = (state: AudioContext['state']) => {
  const context = { state, resume: vi.fn(() => Promise.resolve()) }
  return context
}

const tap = (): boolean => window.dispatchEvent(new Event('touchend'))

describe('resumeOnTap', () => {
  it.each([
    { state: 'suspended' as const, resumes: 1 },
    { state: 'running' as const, resumes: 0 }
  ])('resumes a $state context $resumes times on a tap', ({ state, resumes }) => {
    // Arrange
    const context = makeContext(state)
    resumeOnTap(context)

    // Act
    tap()

    // Assert
    expect(context.resume).toHaveBeenCalledTimes(resumes)
  })

  it('stops listening once the context is closed', () => {
    const context = makeContext('closed')
    const removal = vi.spyOn(window, 'removeEventListener')
    resumeOnTap(context)

    tap()

    expect(context.resume).not.toHaveBeenCalled()
    expect(removal).toHaveBeenCalledWith('touchend', expect.any(Function), true)
    removal.mockRestore()
  })
})
