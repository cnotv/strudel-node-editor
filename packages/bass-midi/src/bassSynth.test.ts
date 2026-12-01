import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBassSynth } from './bassSynth'

const createFakeParameter = () => ({
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  setTargetAtTime: vi.fn(),
  cancelScheduledValues: vi.fn()
})

const createFakeNode = () => {
  const node = {
    connect: vi.fn(() => node),
    gain: createFakeParameter(),
    start: vi.fn(),
    stop: vi.fn()
  }
  return node
}

const audioContext = { currentTime: 2 } as unknown as BaseAudioContext
const destination = createFakeNode() as unknown as AudioNode

// Audio nodes are built with `new`, which an arrow function cannot answer.
function constructFakeNode() {
  return createFakeNode()
}

const OscillatorNodeStub = vi.fn(constructFakeNode)

const oscillatorAt = (callIndex: number) => OscillatorNodeStub.mock.results[callIndex].value

describe('createBassSynth', () => {
  beforeEach(() => {
    vi.stubGlobal('OscillatorNode', OscillatorNodeStub)
    vi.stubGlobal('BiquadFilterNode', vi.fn(constructFakeNode))
    vi.stubGlobal('GainNode', vi.fn(constructFakeNode))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    OscillatorNodeStub.mockClear()
  })

  it('starts a voice at the pitch of the note played', () => {
    const synth = createBassSynth(audioContext, destination)

    synth.noteOn(33, 0.8)

    expect(OscillatorNodeStub).toHaveBeenCalledWith(
      audioContext,
      expect.objectContaining({ frequency: 55 })
    )
    expect(oscillatorAt(0).start).toHaveBeenCalledWith(2)
  })

  it('plays one note at a time, as a bass string does', () => {
    const synth = createBassSynth(audioContext, destination)

    synth.noteOn(28, 0.8)
    synth.noteOn(33, 0.8)

    expect(oscillatorAt(0).stop).toHaveBeenCalled()
    expect(oscillatorAt(1).stop).not.toHaveBeenCalled()
  })

  it('releases the voice once on note off', () => {
    const synth = createBassSynth(audioContext, destination)

    synth.noteOn(28, 0.8)
    synth.noteOff()
    synth.noteOff()

    expect(oscillatorAt(0).stop).toHaveBeenCalledTimes(1)
  })
})
