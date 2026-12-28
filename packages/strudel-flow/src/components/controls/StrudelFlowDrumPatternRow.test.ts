import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StrudelFlowDrumPatternRow from './StrudelFlowDrumPatternRow.vue'
import type { StrudelFlowDrumRow } from '../../types'

const mountRow = (row: Partial<StrudelFlowDrumRow>, showText = false) =>
  mount(StrudelFlowDrumPatternRow, {
    props: {
      row: { sound: 'cp', steps: [], modifiers: {}, pattern: 'bd*4', ...row },
      rowNumber: 1,
      soundGroups: [],
      showText
    }
  })

describe('StrudelFlowDrumPatternRow', () => {
  it('shows the hits of the pattern as lit steps', () => {
    // Act
    const wrapper = mountRow({ sound: 'bd' })

    // Assert
    const lit = wrapper
      .findAll('.strudel-flow-drum-row__step')
      .flatMap((step, index) => (step.classes('strudel-flow-drum-row__step--on') ? [index] : []))
    expect(lit).toEqual([0, 4, 8, 12])
  })

  it('writes the pattern out when a step is switched on', async () => {
    // Arrange
    const wrapper = mountRow({ sound: 'bd' })

    // Act
    await wrapper.findAll('.strudel-flow-drum-row__step')[2]?.trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([
      [{ pattern: 'bd ~ bd ~ bd ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~' }]
    ])
  })

  it('offers a page for each bar of an alternating pattern', () => {
    // Act
    const wrapper = mountRow({ sound: 'cp', pattern: '~ cp ~ [cp ~ ~ <~ cp>]' })

    // Assert
    expect(wrapper.findAll('.strudel-flow-drum-row__page')).toHaveLength(2)
  })

  it('shows a plain level as a knob and a signal as text', () => {
    // Act
    const knob = mountRow({ level: '.45' })
    const signal = mountRow({ level: 'saw.range(.2, .55)' })

    // Assert
    expect(knob.find('input[type="range"]').exists()).toBe(true)
    expect(signal.find('input[type="range"]').exists()).toBe(false)
    expect(signal.find('input.input').element.value).toBe('saw.range(.2, .55)')
  })

  it('shows the pattern as text when asked to', () => {
    // Act
    const wrapper = mountRow({ pattern: 'bd*4' }, true)

    // Assert
    expect(wrapper.find('.strudel-flow-drum-row__step').exists()).toBe(false)
    expect(wrapper.findAll('input.input').some((input) => input.element.value === 'bd*4')).toBe(
      true
    )
  })
})
