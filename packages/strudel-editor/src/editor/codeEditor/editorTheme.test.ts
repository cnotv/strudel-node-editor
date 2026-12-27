import { describe, expect, it } from 'vitest'
import { isDarkColourScheme, pickEditorThemeName } from './editorTheme'

const makeRoot = (setup: (root: HTMLElement) => void = () => undefined): HTMLElement => {
  const root = document.createElement('html')
  setup(root)
  return root
}

describe('isDarkColourScheme', () => {
  it('follows the system setting when the page does not choose', () => {
    expect(isDarkColourScheme(makeRoot(), true)).toBe(true)
    expect(isDarkColourScheme(makeRoot(), false)).toBe(false)
  })

  it('lets a dark class beat a light system', () => {
    const root = makeRoot((element) => element.classList.add('dark'))

    expect(isDarkColourScheme(root, false)).toBe(true)
  })

  it('lets data-theme light beat a dark system', () => {
    const root = makeRoot((element) => {
      element.dataset.theme = 'light'
    })

    expect(isDarkColourScheme(root, true)).toBe(false)
  })

  it('lets data-theme dark beat a light system', () => {
    const root = makeRoot((element) => {
      element.dataset.theme = 'dark'
    })

    expect(isDarkColourScheme(root, false)).toBe(true)
  })
})

describe('pickEditorThemeName', () => {
  it('gives a light editor theme to a light page and a dark one to a dark page', () => {
    expect(pickEditorThemeName(false)).toBe('githubLight')
    expect(pickEditorThemeName(true)).toBe('strudelTheme')
  })
})
