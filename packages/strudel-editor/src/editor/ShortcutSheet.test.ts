import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ShortcutSheet from './ShortcutSheet.vue'
import { STRUDEL_SHORTCUT_ROWS } from './shortcuts'

describe('ShortcutSheet', () => {
  it('lists every shortcut under its group', () => {
    // Act
    const wrapper = mount(ShortcutSheet)

    // Assert
    expect(wrapper.findAll('.shortcut-sheet__row')).toHaveLength(STRUDEL_SHORTCUT_ROWS.length)
    expect(wrapper.findAll('.shortcut-sheet__group-title').map((title) => title.text())).toEqual([
      'Playback',
      'Song',
      'Panels',
      'Help'
    ])
  })

  it('is a labelled modal dialog', () => {
    // Act
    const wrapper = mount(ShortcutSheet)

    // Assert
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.attributes('aria-label')).toBe('Keyboard shortcuts')
  })

  it('closes on Escape', async () => {
    // Arrange
    const wrapper = mount(ShortcutSheet)

    // Act
    await wrapper.get('[role="dialog"]').trigger('keydown.esc')

    // Assert
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('closes when the backdrop is clicked but not when the sheet is', async () => {
    // Arrange
    const wrapper = mount(ShortcutSheet)

    // Act
    await wrapper.get('[role="dialog"]').trigger('click')
    const closedByDialog = wrapper.emitted('close')
    await wrapper.get('.shortcut-sheet__backdrop').trigger('click')

    // Assert
    expect(closedByDialog).toBeUndefined()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
