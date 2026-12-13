import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { STRUDEL_MUSIC_STYLES } from '../config'
import { detectMusicStyle } from '../hints/detectMusicStyle'
import { readStrudelCodeFacts } from '../hints/readStrudelCodeFacts'
import { STRUDEL_GENRE_PRESETS } from '.'

const tutorial = readFileSync(
  resolve(process.cwd(), 'documentation/docs/guides/electronic-genres-tutorial.md'),
  'utf8'
)

// Docusaurus turns "## 1. Techno" into the anchor "1-techno".
const tutorialAnchors = [...tutorial.matchAll(/^## (.+)$/gm)].map(([, heading]) =>
  heading
    .toLowerCase()
    .replace(/[^\d a-z]/g, '')
    .replace(/ /g, '-')
)

describe('STRUDEL_GENRE_PRESETS', () => {
  it('offers the ten genres of the tutorial', () => {
    expect(STRUDEL_GENRE_PRESETS).toHaveLength(10)
  })

  it.each(STRUDEL_GENRE_PRESETS)('$label loads the code the tutorial shows', (preset) => {
    expect(tutorial).toContain(`\`\`\`js title="${preset.id}.strudel"\n${preset.code}\`\`\``)
  })

  it.each(STRUDEL_GENRE_PRESETS)('$label links to a tutorial section', (preset) => {
    expect(tutorialAnchors).toContain(preset.documentationUrl.split('#')[1])
  })

  it.each(STRUDEL_GENRE_PRESETS)('$label is detected as its own style', (preset) => {
    const detection = detectMusicStyle({
      styles: STRUDEL_MUSIC_STYLES,
      pickedStyleId: null,
      facts: readStrudelCodeFacts(preset.code)
    })

    expect(detection).toMatchObject({ source: 'comment', style: { id: preset.styleId } })
  })
})
