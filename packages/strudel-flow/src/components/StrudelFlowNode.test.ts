import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed } from 'vue'
import { createStrudelFlowNodeData } from '../nodeDefaults'
import StrudelFlowNode from './StrudelFlowNode.vue'
import { STRUDEL_FLOW_GRAPH_PROBLEMS } from './graphProblemsKey'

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

describe('StrudelFlowNode problem', () => {
  const mountWithProblems = (nodes: Record<string, string>) =>
    mount(StrudelFlowNode, {
      props: { id: 'slow-1', data: { kind: 'slow', amount: 2 } },
      global: {
        provide: {
          [STRUDEL_FLOW_GRAPH_PROBLEMS as symbol]: computed(() => ({ nodes, cables: {} }))
        }
      }
    })

  it('shows what is wrong on the node and marks the card', () => {
    const wrapper = mountWithProblems({
      'slow-1': 'Nothing feeds this node, so it makes no sound.'
    })

    expect(wrapper.get('[role="alert"]').text()).toBe(
      'Nothing feeds this node, so it makes no sound.'
    )
    expect(wrapper.classes()).toContain('strudel-flow-node--problem')
  })

  it('shows nothing when the node has no problem', () => {
    const wrapper = mountWithProblems({ 'other-1': 'Not this one.' })

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.classes()).not.toContain('strudel-flow-node--problem')
  })
})

describe('StrudelFlowNode hint', () => {
  const beats = createStrudelFlowNodeData('beats')

  it('opens a description and the code the node writes from the question mark', async () => {
    const wrapper = mount(StrudelFlowNode, { props: { id: 'beats-1', data: beats } })
    expect(wrapper.find('[role="note"]').exists()).toBe(false)

    await wrapper.get('button[aria-label="What Beats does"]').trigger('click')

    expect(wrapper.get('[role="note"]').text()).toContain('Drum tracks')
    expect(wrapper.get('[role="note"] pre').text().length).toBeGreaterThan(0)

    await wrapper.get('button[aria-label="What Beats does"]').trigger('click')

    expect(wrapper.find('[role="note"]').exists()).toBe(false)
  })
})
