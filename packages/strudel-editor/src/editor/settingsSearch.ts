import type { StrudelSettingsSection, StrudelSettingsSectionId } from './types'

/**
 * The sections a search leaves showing. Every word typed has to appear in the section's title or
 * its keywords, so "dark theme" finds Appearance and "key model" finds AI.
 * @param sections - every section with the words people may look for it by
 * @param searchText - what was typed
 * @returns the ids that match; every id when nothing is typed
 */
export const matchSettingsSections = (
  sections: readonly StrudelSettingsSection[],
  searchText: string
): StrudelSettingsSectionId[] => {
  const words = searchText.toLowerCase().split(/\s+/).filter(Boolean)
  return sections
    .filter(({ title, keywords }) => {
      const haystack = `${title} ${keywords}`.toLowerCase()
      return words.every((word) => haystack.includes(word))
    })
    .map(({ id }) => id)
}
