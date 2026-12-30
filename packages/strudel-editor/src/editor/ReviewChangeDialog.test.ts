import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ReviewChangeDialog from './ReviewChangeDialog.vue'

const mountDialog = (afterCode = 'a\nnew\nextra') =>
  mount(ReviewChangeDialog, {
    props: { change: { title: 'Add a clap', beforeCode: 'a\nold', afterCode } }
  })

describe('ReviewChangeDialog', () => {
  it('names the edit and counts the lines it touches', () => {
    // Act
    const wrapper = mountDialog()

    // Assert
    expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe('Review Add a clap')
    expect(wrapper.get('[role="status"]').text()).toBe('2 added, 1 removed')
  })

  it('shows the old and the new line side by side, marked as changed', () => {
    // Act
    const wrapper = mountDialog()

    // Assert
    const changed = wrapper.get('.review-change__row--changed')
    expect(changed.get('.review-change__text--before').text()).toBe('old')
    expect(changed.get('.review-change__text--after').text()).toBe('new')
    expect(wrapper.findAll('.review-change__row--added')).toHaveLength(1)
  })

  it('applies from the Apply button', async () => {
    // Arrange
    const wrapper = mountDialog()

    // Act
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Apply')
      ?.trigger('click')

    // Assert
    expect(wrapper.emitted('apply')).toHaveLength(1)
  })

  it('discards from the Discard button, Escape and a click outside', async () => {
    // Arrange
    const wrapper = mountDialog()

    // Act
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Discard')
      ?.trigger('click')
    await wrapper.get('[role="dialog"]').trigger('keydown.esc')
    await wrapper.get('.review-change__backdrop').trigger('click')

    // Assert
    expect(wrapper.emitted('discard')).toHaveLength(3)
  })

  it('cannot apply an edit that changes nothing', () => {
    // Act
    const wrapper = mountDialog('a\nold')

    // Assert
    expect(wrapper.get('[role="status"]').text()).toBe('No changes to the code.')
    expect(
      wrapper
        .findAll('button')
        .find((button) => button.text() === 'Apply')
        ?.attributes('disabled')
    ).toBeDefined()
  })
})
