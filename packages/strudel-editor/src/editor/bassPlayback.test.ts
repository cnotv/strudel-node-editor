import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBassSynthPlayer } from './bassSynthPlayer'
import { readBassPlayback } from './bassStringSetup'
import { BASS_MONITOR_VOLUME_STORAGE_KEY, BASS_SYNTH_VOLUME_STORAGE_KEY } from './config'
import { startStrudelSoundNote } from './strudelPlayback'

vi.mock('./strudelPlayback', () => ({
  prepareStrudelSoundNotes: vi.fn().mockResolvedValue(undefined),
  startStrudelSoundNote: vi.fn()
}))

const createPlayer = (volume: number) =>
  createBassSynthPlayer({
    readSound: () => 'gm_electric_bass_finger',
    readVolume: () => volume,
    onError: vi.fn()
  })

describe('readBassPlayback', () => {
  beforeEach(() => localStorage.clear())

  it.each([
    { stored: null, defaults: undefined, expected: { monitorVolume: 30, synthVolume: 0 } },
    {
      stored: null,
      defaults: { monitorPercent: 0, synthPercent: 100 },
      expected: { monitorVolume: 0, synthVolume: 1 }
    },
    {
      stored: ['40', '50'],
      defaults: { monitorPercent: 0, synthPercent: 100 },
      expected: { monitorVolume: 12, synthVolume: 0.5 }
    }
  ])(
    'reads what the Instrument tab saved: $stored, $defaults',
    ({ stored, defaults, expected }) => {
      // Arrange
      if (stored) {
        localStorage.setItem(BASS_MONITOR_VOLUME_STORAGE_KEY, stored[0])
        localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, stored[1])
      }

      // Act
      const playback = readBassPlayback(defaults)

      // Assert
      expect(playback).toEqual(expected)
    }
  )
})

describe('createBassSynthPlayer', () => {
  const release = vi.fn()

  beforeEach(() => {
    release.mockClear()
    vi.mocked(startStrudelSoundNote).mockReset()
    vi.mocked(startStrudelSoundNote).mockResolvedValue({ release })
  })

  it('ends the held note before the next, one at a time', async () => {
    // Arrange
    const player = createPlayer(0.5)

    // Act
    player.noteOn(28, 0.8)
    player.noteOn(33, 0.8)
    await Promise.resolve()
    await Promise.resolve()

    // Assert
    expect(startStrudelSoundNote).toHaveBeenLastCalledWith('gm_electric_bass_finger', 33, 0.4)
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('plays nothing at volume 0', () => {
    // Arrange
    const player = createPlayer(0)

    // Act
    player.noteOn(28, 0.8)

    // Assert
    expect(startStrudelSoundNote).not.toHaveBeenCalled()
  })
})
