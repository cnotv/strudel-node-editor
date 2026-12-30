import { describe, expect, it } from 'vitest'
import { estimateExport, formatBytes, formatElapsed } from './exportEstimate'

describe('estimateExport', () => {
  it('sizes a WAV from its length, rate, two channels and 16 bits', () => {
    // Act
    const estimate = estimateExport({
      format: 'wav',
      cycleCount: 4,
      cyclesPerSecond: 0.5,
      sampleRate: 44100
    })

    // Assert
    expect(estimate.audioSeconds).toBe(8)
    expect(estimate.bytes).toBe(44 + 8 * 44100 * 4)
  })

  it('sizes an MP3 at 128 kilobits a second', () => {
    // Act
    const estimate = estimateExport({
      format: 'mp3',
      cycleCount: 2,
      cyclesPerSecond: 0.5,
      sampleRate: 44100
    })

    // Assert
    expect(estimate.bytes).toBe(4 * 16000)
  })

  it.each(['midi', 'strudel'] as const)(
    'has no size for %s, which depends on the notes',
    (format) => {
      // Act
      const estimate = estimateExport({
        format,
        cycleCount: 2,
        cyclesPerSecond: 0.5,
        sampleRate: 44100
      })

      // Assert
      expect(estimate.bytes).toBeNull()
      expect(estimate.audioSeconds).toBe(4)
    }
  )

  it('has no length before a tempo is known', () => {
    // Act
    const estimate = estimateExport({
      format: 'wav',
      cycleCount: 2,
      cyclesPerSecond: 0,
      sampleRate: 44100
    })

    // Assert
    expect(estimate.audioSeconds).toBe(0)
  })
})

describe('formatBytes', () => {
  it.each([
    [100, '1 KB'],
    [512 * 1024, '512 KB'],
    [2.8 * 1024 * 1024, '2.8 MB']
  ])('writes %s bytes as %s', (bytes, expected) => {
    // Act
    const text = formatBytes(bytes)

    // Assert
    expect(text).toBe(expected)
  })
})

describe('formatElapsed', () => {
  it.each([
    [0, '0:00'],
    [7.9, '0:07'],
    [150, '2:30'],
    [-3, '0:00']
  ])('writes %s seconds as %s', (seconds, expected) => {
    // Act
    const text = formatElapsed(seconds)

    // Assert
    expect(text).toBe(expected)
  })
})
