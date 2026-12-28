import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import StrudelFlowPartPanel from './StrudelFlowPartPanel.vue'
import type { StrudelFlowNode, StrudelFlowPartGroup } from '../types'

vi.mock('@vue-flow/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@vue-flow/core')>()),
  Handle: { template: '<span />' }
}))

const group: StrudelFlowPartGroup = {
  id: 'part-1',
  name: 'bass',
  tailId: 'gain-1',
  arrangeId: 'arrange',
  memberIds: ['code-1', 'gain-1'],
  titles: [],
  laneNames: ['bass']
}

const members: StrudelFlowNode[] = [
  {
    id: 'code-1',
    type: 'strudel',
    position: { x: 0, y: 0 },
    data: { kind: 'code', code: 'chords' }
  },
  {
    id: 'gain-1',
    type: 'strudel',
    position: { x: 300, y: 0 },
    data: { kind: 'machine', machineId: 'gain', values: { gain: 0.5 } }
  }
]

const mountPanel = () => mount(StrudelFlowPartPanel, { props: { group, members } })

describe('StrudelFlowPartPanel', () => {
  it('shows every node of the part on one panel under the name of the part', () => {
    // Act
    const wrapper = mountPanel()

    // Assert
    expect(wrapper.get('.strudel-flow-part-panel__name').text()).toBe('bass')
    expect(wrapper.findAll('.strudel-flow-part-panel__section')).toHaveLength(2)
    expect(wrapper.text()).toContain('Notes')
    expect(wrapper.text()).toContain('Gain')
  })

  it('reports a change to one node with the id of that node', async () => {
    // Arrange
    const wrapper = mountPanel()
    await wrapper.get('button[aria-label="Add a knob"]').trigger('click')

    // Act
    await wrapper
      .findAll('[role="menuitem"]')
      .find((item) => item.text() === 'Room')
      ?.trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([
      ['gain-1', { kind: 'machine', machineId: 'gain', values: { gain: 0.5, 'extra.room': 0 } }]
    ])
  })

  it('removes a plain node from the part and sends the show-code request for the last node', async () => {
    // Arrange
    const wrapper = mountPanel()

    // Act
    await wrapper.get('button[aria-label="Remove Notes node"]').trigger('click')
    await wrapper.get('button[aria-label="bass options"]').trigger('click')
    await wrapper
      .findAll('[role="menuitem"]')
      .find((item) => item.text() === 'Go to code')
      ?.trigger('click')

    // Assert
    expect(wrapper.emitted('remove')).toEqual([['code-1']])
    expect(wrapper.emitted('showCode')).toEqual([['gain-1']])
  })

  it('mutes the part by muting each instrument node in it and solos from the first one', async () => {
    // Arrange
    const wrapper = mountPanel()

    // Act
    await wrapper.get('button[aria-label="Mute bass"]').trigger('click')
    await wrapper.get('button[aria-label="Solo bass"]').trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([
      ['code-1', { kind: 'code', code: 'chords', muted: true }]
    ])
    expect(wrapper.emitted('solo')).toEqual([['code-1']])
  })
})
