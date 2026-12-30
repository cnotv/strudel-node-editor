import { describe, expect, it } from 'vitest'
import { STRUDEL_SETTINGS_SECTIONS } from './config'
import { matchSettingsSections } from './settingsSearch'

describe('matchSettingsSections', () => {
  it('shows every section when nothing is typed', () => {
    // Act
    const ids = matchSettingsSections(STRUDEL_SETTINGS_SECTIONS, '  ')

    // Assert
    expect(ids).toEqual(STRUDEL_SETTINGS_SECTIONS.map(({ id }) => id))
  })

  it.each([
    ['openrouter', ['ai']],
    ['Dark', ['appearance']],
    ['wrap', ['editor']],
    ['firebase', ['database']],
    ['dark theme', ['appearance']],
    ['key model', ['ai']],
    ['database', ['database']]
  ])('finds %j in %j', (searchText, expected) => {
    // Act
    const ids = matchSettingsSections(STRUDEL_SETTINGS_SECTIONS, searchText)

    // Assert
    expect(ids).toEqual(expected)
  })

  it('finds nothing for a word no section has', () => {
    // Act
    const ids = matchSettingsSections(STRUDEL_SETTINGS_SECTIONS, 'zebra')

    // Assert
    expect(ids).toEqual([])
  })

  it('needs every word to match the same section', () => {
    // Act
    const ids = matchSettingsSections(STRUDEL_SETTINGS_SECTIONS, 'firebase wrap')

    // Assert
    expect(ids).toEqual([])
  })
})
