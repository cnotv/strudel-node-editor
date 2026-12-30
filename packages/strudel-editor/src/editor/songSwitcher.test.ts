import { describe, expect, it } from 'vitest'
import { STRUDEL_RECENT_SONGS_MAX } from './config'
import { neighbourSongId, readStoredRecentSongs, recordRecentSong } from './songSwitcher'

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

describe('neighbourSongId', () => {
  const songIds = ['a', 'b', 'c']

  it.each([
    ['b', 1, 'c'],
    ['b', -1, 'a'],
    ['c', 1, 'a'],
    ['a', -1, 'c']
  ] as const)('after %s, step %s lands on %s', (currentId, step, expected) => {
    // Act
    const neighbour = neighbourSongId(songIds, currentId, step)

    // Assert
    expect(neighbour).toBe(expected)
  })

  it('starts from the ends when the loaded song is not in the library', () => {
    // Assert
    expect(neighbourSongId(songIds, 'unknown', 1)).toBe('a')
    expect(neighbourSongId(songIds, 'unknown', -1)).toBe('c')
  })

  it('has nowhere to go with fewer than two songs', () => {
    // Assert
    expect(neighbourSongId(['a'], 'a', 1)).toBeNull()
    expect(neighbourSongId([], 'a', 1)).toBeNull()
  })
})
