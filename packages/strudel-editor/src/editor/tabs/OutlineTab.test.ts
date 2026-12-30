import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { readCodeBlocks } from '../codeOutline'
import OutlineTab from './OutlineTab.vue'

const blocks = readCodeBlocks('drums: s("bd*4")\n_$: note("c3")\n$: s("hh*8")')

const mountOutline = (shownBlocks = blocks) => mount(OutlineTab, { props: { blocks: shownBlocks } })

describe('OutlineTab', () => {
  it('lists each pattern with its line number', () => {
    // Act
    const wrapper = mountOutline()

    // Assert
    const items = wrapper.findAll('.strudel-outline__item')
    expect(items.map((item) => item.get('.strudel-outline__label').text())).toEqual([
      'drums',
      'note("c3")',
      's("hh*8")'
    ])
    expect(items.map((item) => item.get('.strudel-outline__line').text())).toEqual(['1', '2', '3'])
  })

  it('says how to start a pattern when there is none', () => {
    // Act
    const wrapper = mountOutline([])

    // Assert
    expect(wrapper.text()).toContain('No patterns yet')
    expect(wrapper.find('ol').exists()).toBe(false)
  })

  it('asks to jump to the pattern that was clicked', async () => {
    // Arrange
    const wrapper = mountOutline()

    // Act
    await wrapper.get('button[aria-label="Go to note(\\"c3\\"), line 2"]').trigger('click')

    // Assert
    expect(wrapper.emitted('jump')).toEqual([[blocks[1]]])
  })

  it('offers Mute for a playing pattern and Unmute for a muted one', async () => {
    // Arrange
    const wrapper = mountOutline()

    // Act
    await wrapper.get('button[aria-label="Mute drums"]').trigger('click')
    await wrapper.get('button[aria-label="Unmute note(\\"c3\\")"]').trigger('click')

    // Assert
    expect(wrapper.emitted('toggleMute')).toEqual([[blocks[0]], [blocks[1]]])
    expect(
      wrapper.get('button[aria-label="Unmute note(\\"c3\\")"]').attributes('aria-pressed')
    ).toBe('true')
  })
})
