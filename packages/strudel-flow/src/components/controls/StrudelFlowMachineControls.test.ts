import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StrudelFlowMachineControls from './StrudelFlowMachineControls.vue'

const mountGain = (values: Record<string, number>) =>
  mount(StrudelFlowMachineControls, {
    props: { data: { kind: 'machine', machineId: 'gain', values } }
  })

describe('StrudelFlowMachineControls extra knobs', () => {
  it('adds a knob from the list into the node values', async () => {
    // Arrange
    const wrapper = mountGain({ gain: 0.5 })
    await wrapper.get('button[aria-label="Add a knob"]').trigger('click')

    // Act
    const delay = wrapper.findAll('[role="menuitem"]').find((item) => item.text() === 'Delay')
    await delay?.trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([
      [{ kind: 'machine', machineId: 'gain', values: { gain: 0.5, 'extra.delay': 0 } }]
    ])
  })

  it('removes a knob with its x and keeps the machine own knobs', async () => {
    // Arrange
    const wrapper = mountGain({ gain: 0.5, 'extra.room': 0.2 })

    // Act
    await wrapper.get('button[aria-label="Remove Room knob"]').trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([
      [{ kind: 'machine', machineId: 'gain', values: { gain: 0.5 } }]
    ])
  })
})
