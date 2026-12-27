import { STRUDEL_EDITOR_DARK_THEME, STRUDEL_EDITOR_LIGHT_THEME } from '../config'

/**
 * Whether the page is in its dark colour scheme, decided the way the design tokens decide it:
 * an explicit `dark` class or `data-theme` on the root wins, then the system setting.
 * @param root - the document's root element
 * @param systemPrefersDark - the system's `prefers-color-scheme: dark` setting
 * @returns true when the dashboard around the editor is dark
 */
export const isDarkColourScheme = (root: HTMLElement, systemPrefersDark: boolean): boolean => {
  const explicitTheme = root.dataset.theme
  if (explicitTheme === 'dark' || root.classList.contains('dark')) {
    return true
  }
  if (explicitTheme === 'light') {
    return false
  }
  return systemPrefersDark
}

/**
 * The strudel.cc theme that matches the page, so the editor and the dashboard share one scheme.
 * @param isDark - whether the page is in its dark scheme
 * @returns a strudel.cc theme name
 */
export const pickEditorThemeName = (isDark: boolean): string =>
  isDark ? STRUDEL_EDITOR_DARK_THEME : STRUDEL_EDITOR_LIGHT_THEME
