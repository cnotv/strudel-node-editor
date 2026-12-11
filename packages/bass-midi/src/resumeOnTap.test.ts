import { describe, expect, it, vi } from 'vitest'
import { resumeOnTap } from './resumeOnTap'

const makeContext = (state: AudioContext['state']) => {
  const source = { buffer: null, connect: vi.fn(), start: vi.fn() }
  return {
    state,
    resume: vi.fn(() => Promise.resolve()),
    createBuffer: vi.fn(() => ({}) as AudioBuffer),
    createBufferSource: vi.fn(() => source as unknown as AudioBufferSourceNode),
    destination: {} as AudioDestinationNode,
    sampleRate: 48000,
    source
  }
}

const tap = (): boolean => window.dispatchEvent(new Event('touchend'))

describe('resumeOnTap', () => {
  it.each([
    { state: 'suspended' as const, unlocks: 1 },
    { state: 'running' as const, unlocks: 0 }
  ])('unlocks a $state context $unlocks times on a tap', ({ state, unlocks }) => {
    // Arrange
    const context = makeContext(state)
    resumeOnTap(context)

    // Act
    tap()

    // Assert
    expect(context.resume).toHaveBeenCalledTimes(unlocks)
    expect(context.source.start).toHaveBeenCalledTimes(unlocks)
  })

  it('starts a silent sound inside the tap, which older iOS needs beyond resume', () => {
    // Arrange
    const context = makeContext('suspended')
    resumeOnTap(context)

    // Act
    tap()

    // Assert
    expect(context.createBuffer).toHaveBeenCalledWith(1, 1, 48000)
    expect(context.source.connect).toHaveBeenCalledWith(context.destination)
  })

  it('stops listening once the context is closed', () => {
    // Arrange
    const context = makeContext('closed')
    const removal = vi.spyOn(window, 'removeEventListener')
    resumeOnTap(context)

    // Act
    tap()

    // Assert
    expect(context.resume).not.toHaveBeenCalled()
    expect(removal).toHaveBeenCalledWith('touchend', expect.any(Function), true)
    removal.mockRestore()
  })
})
