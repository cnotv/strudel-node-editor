import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import SongSwitcher from './SongSwitcher.vue'

const recentSongs = [
  { id: 'b', label: 'Song B', code: '' },
  { id: 'a', label: 'Song A', code: '' }
]

const mountSwitcher = (props: Partial<InstanceType<typeof SongSwitcher>['$props']> = {}) =>
  mount(SongSwitcher, {
    attachTo: document.body,
    props: { recentSongs, currentSongId: 'b', canStep: true, ...props }
  })

describe('SongSwitcher', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('asks for the previous and next song', async () => {
    // Arrange
    const wrapper = mountSwitcher()

    // Act
    await wrapper.get('button[aria-label="Previous song"]').trigger('click')
    await wrapper.get('button[aria-label="Next song"]').trigger('click')

    // Assert
    expect(wrapper.emitted('step')).toEqual([[-1], [1]])
  })

  it('has nowhere to step with one song', () => {
    // Act
    const wrapper = mountSwitcher({ canStep: false })

    // Assert
    expect(wrapper.get('button[aria-label="Next song"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button[aria-label="Previous song"]').attributes('disabled')).toBeDefined()
  })

  it('lists the recent songs, newest first, and picks one', async () => {
    // Arrange
    const wrapper = mountSwitcher()

    // Act
    await wrapper.get('button[aria-label="Recent songs"]').trigger('click')
    await nextTick()
    const items = [...document.body.querySelectorAll<HTMLButtonElement>('.song-switcher__item')]
    items[1]?.click()

    // Assert
    expect(items.map((item) => item.textContent?.trim())).toEqual(['Song B', 'Song A'])
    expect(items[0]?.getAttribute('aria-current')).toBe('true')
    expect(wrapper.emitted('select')).toEqual([['a']])
  })

  it('has nothing to open before any song was loaded', () => {
    // Act
    const wrapper = mountSwitcher({ recentSongs: [] })

    // Assert
    expect(wrapper.get('button[aria-label="Recent songs"]').attributes('disabled')).toBeDefined()
  })
})
