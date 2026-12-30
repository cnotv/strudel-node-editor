import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { Select } from '../../components/ui/select'
import {
  STRUDEL_FAVOURITE_SONGS_STORAGE_KEY,
  STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY
} from '../config'
import PatternLibrary from './PatternLibrary.vue'

const mountLibrary = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: {} }]
  })
  await router.push('/')
  return mount(PatternLibrary, {
    props: {
      savedPatterns: [],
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

describe('PatternLibrary filters', () => {
  beforeEach(() => localStorage.clear())

  const mountFilterLibrary = async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: {} }]
    })
    await router.push('/')
    return mount(PatternLibrary, {
      props: {
        savedPatterns: [{ id: 'mine', label: 'Mine (boom bap)', code: 'setcpm(90/4)' }],
        songs: [
          { id: 'fast', label: 'Fast One (psytrance)', code: 'setcpm(145/4)' },
          { id: 'mid', label: 'Mid One (jazz funk)', code: 'setcpm(100/4)' }
        ],
        currentCode: '',
        queue: []
      },
      global: { plugins: [router] }
    })
  }

  const listedLabels = (wrapper: Awaited<ReturnType<typeof mountFilterLibrary>>): string[] =>
    wrapper.findAll('.strudel-patterns__link').map((link) => link.text())

  const pressChip = async (
    wrapper: Awaited<ReturnType<typeof mountFilterLibrary>>,
    label: string
  ): Promise<void> => {
    await wrapper
      .findAll('.strudel-patterns__chip')
      .find((chip) => chip.text().includes(label))
      ?.trigger('click')
  }

  it('narrows the list to a tempo band and back', async () => {
    // Arrange
    const wrapper = await mountFilterLibrary()

    // Act
    await pressChip(wrapper, 'Fast')
    const fast = listedLabels(wrapper)
    await pressChip(wrapper, 'Fast')

    // Assert
    expect(fast).toEqual(['Fast One (psytrance)'])
    expect(listedLabels(wrapper)).toHaveLength(3)
  })

  it('narrows the list to a style from the style picker', async () => {
    // Arrange
    const wrapper = await mountFilterLibrary()

    // Act
    wrapper.findComponent(Select).vm.$emit('update:modelValue', 'jazz funk')
    await wrapper.vm.$nextTick()

    // Assert
    expect(listedLabels(wrapper)).toEqual(['Mid One (jazz funk)'])
  })

  it('marks favourites, remembers them and shows only them on request', async () => {
    // Arrange
    const wrapper = await mountFilterLibrary()

    // Act
    await wrapper.get('button[aria-label="Add Mid One (jazz funk) to favourites"]').trigger('click')
    await pressChip(wrapper, 'Favourites')

    // Assert
    expect(listedLabels(wrapper)).toEqual(['Mid One (jazz funk)'])
    expect(JSON.parse(localStorage.getItem(STRUDEL_FAVOURITE_SONGS_STORAGE_KEY) ?? '[]')).toEqual([
      'mid'
    ])
    expect(
      wrapper.find('button[aria-label="Remove Mid One (jazz funk) from favourites"]').exists()
    ).toBe(true)
  })

  it('says so when nothing matches, and Clear brings everything back', async () => {
    // Arrange
    const wrapper = await mountFilterLibrary()
    await pressChip(wrapper, 'Favourites')

    // Act
    const empty = wrapper.get('.strudel-patterns__empty').text()
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Clear')
      ?.trigger('click')

    // Assert
    expect(empty).toBe('No patterns found')
    expect(listedLabels(wrapper)).toHaveLength(3)
  })

  it('combines the search text with the filters', async () => {
    // Arrange
    const wrapper = await mountFilterLibrary()

    // Act
    await wrapper.get('input[aria-label="Search music"]').setValue('one')
    await pressChip(wrapper, 'Medium')

    // Assert
    expect(listedLabels(wrapper)).toEqual(['Mid One (jazz funk)'])
  })
})
