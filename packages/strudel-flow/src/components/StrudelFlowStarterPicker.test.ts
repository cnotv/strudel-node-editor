import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StrudelFlowStarterPicker from './StrudelFlowStarterPicker.vue'

describe('StrudelFlowStarterPicker', () => {
  it('offers the three starters by name', () => {
    const wrapper = mount(StrudelFlowStarterPicker)

    expect(wrapper.findAll('button').map((button) => button.text())).toEqual([
      'Beat',
      'Bass line',
      'Full song'
    ])
  })

  it('hands the chosen starter over with its nodes and cables', async () => {
    const wrapper = mount(StrudelFlowStarterPicker)

    await wrapper.findAll('button')[1].trigger('click')

    const [rack] = wrapper.emitted('pick')?.[0] ?? []
    expect(rack).toMatchObject({ name: 'Bass line' })
    expect((rack as { nodes: unknown[] }).nodes).toHaveLength(3)
  })
})
