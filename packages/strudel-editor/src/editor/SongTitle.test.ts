import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SongTitle from './SongTitle.vue'

const mountTitle = (props: Partial<InstanceType<typeof SongTitle>['$props']> = {}) =>
  mount(SongTitle, {
    attachTo: document.body,
    props: { name: 'Late fusion', isEdited: false, savedAtLabel: '', ...props }
  })

describe('SongTitle', () => {
  it('shows only the name before anything changes', () => {
    // Act
    const wrapper = mountTitle()

    // Assert
    expect(wrapper.text()).toBe('Late fusion')
    expect(wrapper.find('.song-title__save').exists()).toBe(false)
  })

  it('shows Edited and a Save button once the code changed', () => {
    // Act
    const wrapper = mountTitle({ isEdited: true })

    // Assert
    expect(wrapper.get('.song-title__status').text()).toBe('Edited')
    expect(wrapper.find('.song-title__save').exists()).toBe(true)
  })

  it('shows when the song was saved after a save', () => {
    // Act
    const wrapper = mountTitle({ savedAtLabel: '12:04' })

    // Assert
    expect(wrapper.get('.song-title__status').text()).toBe('Saved 12:04')
    expect(wrapper.find('.song-title__save').exists()).toBe(false)
  })

  it('asks to save under the same name when Save is pressed', async () => {
    // Arrange
    const wrapper = mountTitle({ isEdited: true })

    // Act
    await wrapper.get('.song-title__save').trigger('click')

    // Assert
    expect(wrapper.emitted('save')).toHaveLength(1)
  })

  it('turns the name into a field holding the current name when clicked', async () => {
    // Arrange
    const wrapper = mountTitle()

    // Act
    await wrapper.get('.song-title__name').trigger('click')

    // Assert
    expect(wrapper.get<HTMLInputElement>('input[aria-label="Song name"]').element.value).toBe(
      'Late fusion'
    )
  })

  it('renames to the trimmed new name on Enter', async () => {
    // Arrange
    const wrapper = mountTitle()
    await wrapper.get('.song-title__name').trigger('click')
    const field = wrapper.get('input[aria-label="Song name"]')

    // Act
    await field.setValue('  Late fusion v2 ')
    await field.trigger('keydown.enter')

    // Assert
    expect(wrapper.emitted('rename')).toEqual([['Late fusion v2']])
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it.each([
    ['blank', '   '],
    ['unchanged', 'Late fusion']
  ])('asks for nothing when the new name is %s', async (_label, draft) => {
    // Arrange
    const wrapper = mountTitle()
    await wrapper.get('.song-title__name').trigger('click')
    const field = wrapper.get('input[aria-label="Song name"]')

    // Act
    await field.setValue(draft)
    await field.trigger('keydown.enter')

    // Assert
    expect(wrapper.emitted('rename')).toBeUndefined()
  })

  it('leaves the name alone on Escape', async () => {
    // Arrange
    const wrapper = mountTitle()
    await wrapper.get('.song-title__name').trigger('click')
    const field = wrapper.get('input[aria-label="Song name"]')

    // Act
    await field.setValue('Something else')
    await field.trigger('keydown.esc')

    // Assert
    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(wrapper.get('.song-title__name').text()).toBe('Late fusion')
  })
})
