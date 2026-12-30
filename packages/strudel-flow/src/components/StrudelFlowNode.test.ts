import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import StrudelFlowNode from './StrudelFlowNode.vue'

vi.mock('@vue-flow/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@vue-flow/core')>()),
  Handle: { template: '<span />' }
}))

describe('StrudelFlowNode options menu', () => {
  it('asks to show the node in the code from Go to code', async () => {
    // Arrange
    const wrapper = mount(StrudelFlowNode, {
      props: { id: 'gain-1', data: { kind: 'machine', machineId: 'gain', values: { gain: 0.5 } } }
    })
    await wrapper.get('button[aria-label="Gain options"]').trigger('click')

    // Act
    const goToCode = wrapper
      .findAll('[role="menuitem"]')
      .find((item) => item.text() === 'Go to code')
    await goToCode?.trigger('click')

    // Assert
    expect(wrapper.emitted('showCode')).toEqual([['gain-1']])
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })
})

describe('StrudelFlowNode playing state', () => {
  it.each([
    [true, true],
    [false, false]
  ])('marks the card as playing when isPlaying is %s', (isPlaying, expected) => {
    // Arrange
    const wrapper = mount(StrudelFlowNode, {
      props: {
        id: 'gain-1',
        data: { kind: 'machine', machineId: 'gain', values: { gain: 0.5 } },
        isPlaying
      }
    })

    // Act
    const marked = wrapper.classes('strudel-flow-node--playing')

    // Assert
    expect(marked).toBe(expected)
  })
})

describe('StrudelFlowNode activity light', () => {
  const beats = { kind: 'beats' as const, steps: 16, rows: [], showModifiers: false }

  it('lights an instrument while it plays and shows it hollow once muted', async () => {
    const wrapper = mount(StrudelFlowNode, {
      props: { id: 'beats-1', data: beats, isPlaying: true }
    })

    expect(wrapper.get('.strudel-flow-activity').classes()).toContain(
      'strudel-flow-activity--active'
    )

    await wrapper.setProps({ data: { ...beats, muted: true } })

    expect(wrapper.get('.strudel-flow-activity').classes()).toContain(
      'strudel-flow-activity--muted'
    )
  })

  it('draws no light on a node that is not an instrument', () => {
    const wrapper = mount(StrudelFlowNode, {
      props: { id: 'slow-1', data: { kind: 'slow', amount: 2 }, isPlaying: true }
    })

    expect(wrapper.find('.strudel-flow-activity').exists()).toBe(false)
  })
})
