import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY } from '../config'
import PatternLibrary from './PatternLibrary.vue'

const mountLibrary = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: {} }]
  })
  await router.push('/')
  return mount(PatternLibrary, {
    props: {
      panel: 'music',
      savedPatterns: [],
      examples: [],
      songs: [{ id: 'one', label: 'One', code: 'a' }],
      currentCode: '',
      queue: []
    },
    global: { plugins: [router] }
  })
}

describe('PatternLibrary Samples group', () => {
  beforeEach(() => localStorage.clear())

  it('folds away and remembers the choice', async () => {
    // Arrange
    const wrapper = await mountLibrary()
    const toggle = wrapper.get('.strudel-patterns__group-toggle')

    // Act
    await toggle.trigger('click')

    // Assert
    expect(toggle.text()).toContain('Samples')
    expect(wrapper.get('.strudel-patterns__list').isVisible()).toBe(false)
    expect(localStorage.getItem(STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY)).toBe('true')
  })

  it('opens folded when it was left folded', async () => {
    // Arrange
    localStorage.setItem(STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY, 'true')

    // Act
    const wrapper = await mountLibrary()

    // Assert
    expect(wrapper.get('.strudel-patterns__group-toggle').attributes('aria-expanded')).toBe('false')
  })
})
