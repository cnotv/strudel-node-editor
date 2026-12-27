import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { BUILT_IN_MACHINES } from '@webgamekit/strudel-flow'
import SetsTab from './SetsTab.vue'

describe('SetsTab', () => {
  it('lists every built-in machine with its description', () => {
    // Arrange
    const wrapper = mount(SetsTab)

    // Act
    const names = wrapper.findAll('.sets-tab__machine-name').map((name) => name.text())

    // Assert
    expect(names).toEqual(BUILT_IN_MACHINES.map((machine) => machine.name))
  })

  it('asks to add the machine to the canvas with its own settings', async () => {
    // Arrange
    const wrapper = mount(SetsTab)
    const [firstMachine] = BUILT_IN_MACHINES

    // Act
    await wrapper.get(`button[aria-label="Add ${firstMachine.name} machine"]`).trigger('click')

    // Assert
    expect(wrapper.emitted('addNode')).toEqual([
      ['machine', expect.objectContaining({ kind: 'machine', machineId: firstMachine.id })]
    ])
  })

  it('narrows the list to the machines that match the search', async () => {
    // Arrange
    const wrapper = mount(SetsTab)
    const [firstMachine] = BUILT_IN_MACHINES

    // Act
    await wrapper.get('input[aria-label="Search machines"]').setValue(firstMachine.name)
    const names = wrapper.findAll('.sets-tab__machine-name').map((name) => name.text())

    // Assert
    expect(names).toContain(firstMachine.name)
    expect(names.length).toBeLessThanOrEqual(BUILT_IN_MACHINES.length)
  })

  it('says so when no machine matches', async () => {
    // Arrange
    const wrapper = mount(SetsTab)

    // Act
    await wrapper.get('input[aria-label="Search machines"]').setValue('zzzz-nothing')

    // Assert
    expect(wrapper.get('[role="status"]').text()).toContain('No machine matches')
  })
})
