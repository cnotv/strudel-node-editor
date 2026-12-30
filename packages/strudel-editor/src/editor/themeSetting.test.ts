import { describe, expect, it } from 'vitest'
import { applyTheme, readStoredTheme } from './themeSetting'

describe('readStoredTheme', () => {
  it.each([
    [null, 'system'],
    ['light', 'light'],
    ['dark', 'dark'],
    ['system', 'system'],
    ['purple', 'system']
  ])('reads %j as %s', (stored, expected) => {
    // Act
    const choice = readStoredTheme(stored)

    // Assert
    expect(choice).toBe(expected)
  })
})

describe('applyTheme', () => {
  it('sets an explicit theme on the root and clears it for the system choice', () => {
    // Arrange
    const root = document.createElement('html')

    // Act
    applyTheme(root, 'dark')
    const whileDark = root.dataset.theme
    applyTheme(root, 'system')

    // Assert
    expect(whileDark).toBe('dark')
    expect(root.dataset.theme).toBeUndefined()
  })
})
