import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { STRUDEL_RECENT_SONGS_STORAGE_KEY } from './config'
import { useRecentSongs } from './useRecentSongs'

describe('useRecentSongs', () => {
  beforeEach(() => localStorage.clear())

  it('records the song loaded at the start and each one after it', async () => {
    // Arrange
    const loadedSongId = ref('a')
    const recent = useRecentSongs(loadedSongId)

    // Act
    loadedSongId.value = 'b'
    await nextTick()

    // Assert
    expect(recent.value).toEqual(['b', 'a'])
    expect(JSON.parse(localStorage.getItem(STRUDEL_RECENT_SONGS_STORAGE_KEY) ?? '[]')).toEqual([
      'b',
      'a'
    ])
  })

  it('carries on from the list of an earlier visit', () => {
    // Arrange
    localStorage.setItem(STRUDEL_RECENT_SONGS_STORAGE_KEY, '["x","y"]')

    // Act
    const recent = useRecentSongs(ref('z'))

    // Assert
    expect(recent.value).toEqual(['z', 'x', 'y'])
  })

  it('records nothing for an empty id', () => {
    // Act
    const recent = useRecentSongs(ref(''))

    // Assert
    expect(recent.value).toEqual([])
  })
})
