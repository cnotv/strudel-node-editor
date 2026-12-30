import type { StrudelThemeChoice } from './types'

/**
 * The stored theme choice, which anyone could have edited.
 * @param storedText - the stored value, or null
 * @returns light or dark when that is what is stored, otherwise follow the system
 */
export const readStoredTheme = (storedText: string | null): StrudelThemeChoice =>
  storedText === 'light' || storedText === 'dark' ? storedText : 'system'

/**
 * Applies the choice the way the design tokens read it: an explicit `data-theme` on the root wins,
 * and none leaves the system setting in charge.
 * @param root - the document's root element
 * @param choice - the theme chosen
 */
export const applyTheme = (root: HTMLElement, choice: StrudelThemeChoice): void => {
  if (choice === 'system') {
    delete root.dataset.theme
    return
  }
  root.dataset.theme = choice
}
