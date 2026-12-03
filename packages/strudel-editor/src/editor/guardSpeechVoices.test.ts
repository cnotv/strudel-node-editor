import { describe, expect, it } from 'vitest'
import { guardSpeechVoices } from './guardSpeechVoices'

const voice = { name: 'Alice' }

// Brave on iPhone copies a voice into the list, and throws while the list is still empty.
const copyFirstVoice = (voices: object[]) => (): object[] => [
  ...voices,
  Object.create(Object.getPrototypeOf(voices[0]))
]

describe('guardSpeechVoices', () => {
  it.each([
    { title: 'throws', voices: [], expectedCount: 0 },
    { title: 'works', voices: [voice], expectedCount: 2 }
  ])('reads the voices when the browser list $title', ({ voices, expectedCount }) => {
    // Arrange
    const synthesis = { getVoices: copyFirstVoice(voices) }

    // Act
    guardSpeechVoices(synthesis)

    // Assert
    expect(synthesis.getVoices()).toHaveLength(expectedCount)
  })

  it('does nothing where the browser has no speech', () => {
    expect(() => guardSpeechVoices(undefined)).not.toThrow()
  })
})
