import { describe, expect, it } from 'vitest'
import { BAND_SONGS } from '.'
import { ELECTRO_TUNES } from '..'

const BASS_SOUND = /\.s\("gm_(acoustic|electric|fretless|slap)_bass[\d_a-z]*"\)/
const GUITAR_SOUND = /\.s\("gm_[_a-z]*guitar[_a-z]*"\)/
const PIANO_SOUND = /\.s\("(piano|gm_epiano[12])"\)/

const STYLE_TEMPOS: [string, number, number][] = [
  ['velvet-hours', 80, 95],
  ['after-midnight-call', 60, 90],
  ['river-of-mercy', 60, 85],
  ['blue-lantern', 60, 95],
  ['rooftop-strut', 75, 100],
  ['last-train-blues', 50, 85],
  ['mare-calma', 80, 100],
  ['rainy-desk', 70, 90],
  ['corner-crate', 80, 98],
  ['drowned-streetlight', 65, 95],
  ['paper-letters', 65, 95],
  ['slow-snowfall', 60, 90],
  ['county-line', 70, 95],
  ['sweet-harbour', 65, 90],
  ['echo-chamber', 65, 90]
]

const readSongCode = (songId: string): string =>
  BAND_SONGS.find(({ id }) => id === songId)?.code ?? ''

describe('BAND_SONGS', () => {
  it('ships one song per style, all listed among the songs', () => {
    // Arrange
    const expectedIds = STYLE_TEMPOS.map(([songId]) => songId)

    // Act
    const songIds = BAND_SONGS.map(({ id }) => id)

    // Assert
    expect(songIds).toEqual(expectedIds)
    expect(ELECTRO_TUNES).toEqual(expect.arrayContaining(BAND_SONGS))
  })

  it.each(STYLE_TEMPOS)('%s plays at %i to %i beats a minute', (songId, slowest, fastest) => {
    // Arrange
    const code = readSongCode(songId)

    // Act
    const beatsPerMinute = Number(/setcpm\((\d+)\/4\)/.exec(code)?.[1])

    // Assert
    expect(beatsPerMinute).toBeGreaterThanOrEqual(slowest)
    expect(beatsPerMinute).toBeLessThanOrEqual(fastest)
  })

  it.each(STYLE_TEMPOS)('%s has a bass, a guitar and a piano part', (songId) => {
    // Arrange
    const code = readSongCode(songId)

    // Act
    const parts = [BASS_SOUND, GUITAR_SOUND, PIANO_SOUND].map((sound) => sound.test(code))

    // Assert
    expect(parts).toEqual([true, true, true])
  })
})
