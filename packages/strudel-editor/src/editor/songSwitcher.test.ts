import { describe, expect, it } from 'vitest'
import { STRUDEL_RECENT_SONGS_MAX } from './config'
import { readStoredRecentSongs, recordRecentSong } from './songSwitcher'

describe('recordRecentSong', () => {
  it('puts the song first and keeps it once', () => {
    // Act
    const recent = recordRecentSong(['a', 'b', 'c'], 'b')

    // Assert
    expect(recent).toEqual(['b', 'a', 'c'])
  })

  it('forgets the oldest past the limit', () => {
    // Arrange
    const full = Array.from({ length: STRUDEL_RECENT_SONGS_MAX }, (_, index) => `song-${index}`)

    // Act
    const recent = recordRecentSong(full, 'new')

    // Assert
    expect(recent).toHaveLength(STRUDEL_RECENT_SONGS_MAX)
    expect(recent[0]).toBe('new')
    expect(recent).not.toContain(`song-${STRUDEL_RECENT_SONGS_MAX - 1}`)
  })
})

describe('readStoredRecentSongs', () => {
  it.each([
    [null, []],
    ['["a","b"]', ['a', 'b']],
    ['["a",3,null,"b"]', ['a', 'b']],
    ['{"a":1}', []],
    ['not json', []]
  ])('reads %j as %j', (stored, expected) => {
    // Act
    const recent = readStoredRecentSongs(stored)

    // Assert
    expect(recent).toEqual(expected)
  })
})
