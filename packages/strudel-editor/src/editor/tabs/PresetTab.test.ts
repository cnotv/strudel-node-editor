import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Select } from '../../components/ui/select'
import { STRUDEL_MUSIC_STYLES, STRUDEL_STYLE_PICKER_DETECT } from '../config'
import type { StrudelHint, StrudelStyleDetection, StrudelStyleSource } from '../types'
import { STRUDEL_GENRE_PRESETS } from '../presets'
import PresetTab from './PresetTab.vue'

const houseStyle = STRUDEL_MUSIC_STYLES.find((style) => style.id === 'house')!

const clapHint: StrudelHint = {
  id: 'instrument-clap',
  kind: 'instrument',
  title: 'Add a clap on two and four',
  reason: 'A clap on the backbeat is the other half of the house groove.',
  snippet: 's("~ cp ~ cp")',
  actionLabel: 'Add',
  edits: [{ from: 0, to: 0, insert: '$: s("~ cp ~ cp")' }]
}

const muteHint: StrudelHint = {
  id: 'review-off-style-3',
  kind: 'review',
  title: 'Mute the melody on line 3',
  reason: "House isn't usually built with melody.",
  snippet: '_$:',
  actionLabel: 'Mute',
  edits: [{ from: 0, to: 0, insert: '_' }]
}

const breakdownHint: StrudelHint = {
  id: 'idea-breakdown',
  kind: 'idea',
  title: 'Drop the drums every fourth bar on line 2',
  reason: 'A bar without drums lets the loop breathe.',
  snippet: '.mask("<1 1 1 0>")',
  actionLabel: 'Add',
  edits: [{ from: 0, to: 0, insert: '.mask("<1 1 1 0>")' }]
}

const mountPresetTab = (detection: StrudelStyleDetection | null, hints: StrudelHint[]) =>
  mount(PresetTab, {
    props: {
      presets: STRUDEL_GENRE_PRESETS,
      musicStyles: STRUDEL_MUSIC_STYLES,
      pickedStyleId: null,
      detection,
      hints
    }
  })

describe('PresetTab', () => {
  it.each([
    { source: 'picker' as StrudelStyleSource, expectedText: 'House, picked here' },
    { source: 'comment' as StrudelStyleSource, expectedText: 'House, from the first-line comment' },
    {
      source: 'code' as StrudelStyleSource,
      expectedText: 'House, guessed from the tempo and sounds'
    }
  ])('says the style came from the $source', ({ source, expectedText }) => {
    // Arrange
    const detection = { style: houseStyle, source }

    // Act
    const wrapper = mountPresetTab(detection, [clapHint])

    // Assert
    expect(wrapper.find('.strudel-preset__style').text()).toContain(expectedText)
  })

  it('shows each hint with its reason, its code and an Add button that applies it', async () => {
    // Arrange
    const wrapper = mountPresetTab({ style: houseStyle, source: 'comment' }, [clapHint])

    // Act
    await wrapper.find('.strudel-preset__item button').trigger('click')

    // Assert
    const hintItem = wrapper.find('.strudel-preset__item')
    expect(hintItem.text()).toContain('Add a clap on two and four')
    expect(hintItem.text()).toContain('the other half of the house groove')
    expect(hintItem.find('code').text()).toBe('s("~ cp ~ cp")')
    expect(wrapper.emitted('apply')).toEqual([['instrument-clap']])
  })

  it.each([
    { name: 'no style', detection: null, expectedText: 'Name a style in the first line' },
    {
      name: 'nothing missing',
      detection: { style: houseStyle, source: 'comment' as StrudelStyleSource },
      expectedText: 'Nothing missing'
    }
  ])('explains an empty list when there is $name', ({ detection, expectedText }) => {
    // Arrange
    const hints: StrudelHint[] = []

    // Act
    const wrapper = mountPresetTab(detection, hints)

    // Assert
    expect(wrapper.find('.strudel-preset__item').exists()).toBe(false)
    expect(wrapper.text()).toContain(expectedText)
  })

  it.each([
    { pickedValue: 'techno', expectedStyleId: 'techno' },
    { pickedValue: STRUDEL_STYLE_PICKER_DETECT, expectedStyleId: null }
  ])('picks $pickedValue from the style picker', ({ pickedValue, expectedStyleId }) => {
    // Arrange
    const wrapper = mountPresetTab(null, [])

    // Act
    wrapper.findAllComponents(Select)[1].vm.$emit('update:modelValue', pickedValue)

    // Assert
    expect(wrapper.emitted('pick')).toEqual([[expectedStyleId]])
  })

  it('groups the hints into review, missing and keep going, each button labelled by its action', () => {
    // Arrange
    const hints = [muteHint, clapHint, breakdownHint]

    // Act
    const wrapper = mountPresetTab({ style: houseStyle, source: 'comment' }, hints)

    // Assert
    const sections = wrapper.findAll('.strudel-preset__section').map((section) => ({
      title: section.find('.strudel-preset__section-title').text(),
      buttons: section.findAll('button').map((button) => button.attributes('aria-label'))
    }))
    expect(sections).toEqual([
      { title: 'Review what is there', buttons: ['Mute: Mute the melody on line 3'] },
      { title: 'Missing for House', buttons: ['Add: Add a clap on two and four'] },
      { title: 'Keep going', buttons: ['Add: Drop the drums every fourth bar on line 2'] }
    ])
  })

  it('says nothing is missing even while there is still something to review or try', () => {
    // Arrange
    const hints = [muteHint, breakdownHint]

    // Act
    const wrapper = mountPresetTab({ style: houseStyle, source: 'comment' }, hints)

    // Assert
    expect(wrapper.text()).toContain('Nothing missing')
    expect(wrapper.findAll('.strudel-preset__item')).toHaveLength(2)
  })

  it('shows the picked preset with its tips and docs link, and loads it', async () => {
    // Arrange
    const [preset] = STRUDEL_GENRE_PRESETS
    const wrapper = mountPresetTab(null, [])

    // Act
    wrapper.findAllComponents(Select)[0].vm.$emit('update:model-value', preset.id)
    await wrapper.vm.$nextTick()
    const picked = wrapper.find('.strudel-preset__genre')
    await picked.find('button').trigger('click')

    // Assert
    expect(picked.findAll('li')).toHaveLength(preset.tips.length)
    expect(picked.find('a').attributes('href')).toBe(preset.documentationUrl)
    expect(wrapper.emitted('load')).toEqual([[preset.id]])
  })
})
