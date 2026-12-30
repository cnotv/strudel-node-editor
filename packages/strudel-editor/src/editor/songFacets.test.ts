import { describe, expect, it } from 'vitest'
import {
  filterSongs,
  hasActiveFilters,
  listSongStyles,
  readSongStyle,
  readSongTempo,
  readStoredFavourites,
  readTempoBand,
  toggleFavourite
} from './songFacets'
import type { StrudelSongFilters } from './types'

const noFilters: StrudelSongFilters = {
  query: '',
  style: '',
  tempoBand: null,
  favouritesOnly: false
}

const songs = [
  { id: 'a', label: 'Acid Doom (psytrance doom)', code: 'setcpm(145/4)\n$: s("bd")' },
  { id: 'b', label: 'Basement Tape (boom bap)', code: 'setcpm(90/4)\n$: s("hh")' },
  { id: 'c', label: 'Late Fusion (jazz funk)', code: 'setcpm(100/4)\n$: note("c")' },
  { id: 'd', label: 'My loop', code: '$: s("bd")' }
]

describe('readSongStyle', () => {
  it.each([
    ['Late Fusion (jazz funk)', 'jazz funk'],
    ['Late Fusion (Jazz Funk) ', 'jazz funk'],
    ['My loop', null],
    ['Half (open', null]
  ])('reads %j as %j', (label, expected) => {
    // Act
    const style = readSongStyle(label)

    // Assert
    expect(style).toBe(expected)
  })
})

describe('readSongTempo', () => {
  it.each([
    ['setcpm(145/4)', 145],
    ['setcpm( 90 / 4 )', 90],
    ['setcpm(30)', 120],
    ['$: s("bd")', null],
    ['setcpm(x)', null]
  ])('reads %j as %s', (code, expected) => {
    // Act
    const tempo = readSongTempo(code)

    // Assert
    expect(tempo).toBe(expected)
  })
})

describe('readTempoBand', () => {
  it.each([
    [60, 'slow'],
    [99, 'slow'],
    [100, 'medium'],
    [139, 'medium'],
    [140, 'fast'],
    [174, 'fast']
  ])('puts %s in %s', (beatsPerMinute, expected) => {
    // Act
    const band = readTempoBand(beatsPerMinute)

    // Assert
    expect(band).toBe(expected)
  })
})

describe('listSongStyles', () => {
  it('lists each style once, in order, skipping songs that name none', () => {
    // Act
    const styles = listSongStyles([...songs, { id: 'e', label: 'Other (boom bap)', code: '' }])

    // Assert
    expect(styles).toEqual(['boom bap', 'jazz funk', 'psytrance doom'])
  })
})

describe('favourites', () => {
  it('adds a song and takes it out again', () => {
    // Act
    const added = toggleFavourite(['a'], 'b')
    const removed = toggleFavourite(added, 'a')

    // Assert
    expect(added).toEqual(['a', 'b'])
    expect(removed).toEqual(['b'])
  })

  it.each([
    [null, []],
    ['["a","b"]', ['a', 'b']],
    ['["a",1]', ['a']],
    ['{}', []],
    ['nope', []]
  ])('reads the stored %j as %j', (stored, expected) => {
    // Act
    const favourites = readStoredFavourites(stored)

    // Assert
    expect(favourites).toEqual(expected)
  })
})

describe('filterSongs', () => {
  const idsOf = (filters: Partial<StrudelSongFilters>, favourites: string[] = []): string[] =>
    filterSongs(songs, { ...noFilters, ...filters }, favourites).map(({ id }) => id)

  it('keeps every song with no filter on', () => {
    // Assert
    expect(idsOf({})).toEqual(['a', 'b', 'c', 'd'])
  })

  it('searches the name and the code', () => {
    // Assert
    expect(idsOf({ query: 'fusion' })).toEqual(['c'])
    expect(idsOf({ query: 'note(' })).toEqual(['c'])
  })

  it('filters by the style in the name', () => {
    // Assert
    expect(idsOf({ style: 'boom bap' })).toEqual(['b'])
  })

  it('filters by tempo band, leaving out songs that set no tempo', () => {
    // Assert
    expect(idsOf({ tempoBand: 'fast' })).toEqual(['a'])
    expect(idsOf({ tempoBand: 'medium' })).toEqual(['c'])
    expect(idsOf({ tempoBand: 'slow' })).toEqual(['b'])
  })

  it('shows only favourites when asked', () => {
    // Assert
    expect(idsOf({ favouritesOnly: true }, ['b', 'd'])).toEqual(['b', 'd'])
  })

  it('needs every filter that is on to match', () => {
    // Assert
    expect(idsOf({ tempoBand: 'fast', favouritesOnly: true }, ['b'])).toEqual([])
    expect(idsOf({ query: 'a', style: 'psytrance doom', tempoBand: 'fast' })).toEqual(['a'])
  })
})

describe('hasActiveFilters', () => {
  it('is false for the empty filters, and for blank search text', () => {
    // Assert
    expect(hasActiveFilters(noFilters)).toBe(false)
    expect(hasActiveFilters({ ...noFilters, query: '  ' })).toBe(false)
  })

  it.each([
    { query: 'x' },
    { style: 'jazz funk' },
    { tempoBand: 'fast' as const },
    { favouritesOnly: true }
  ])('is true for %j', (change) => {
    // Assert
    expect(hasActiveFilters({ ...noFilters, ...change })).toBe(true)
  })
})
