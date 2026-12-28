import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StrudelFlowDrumPatternRow from './StrudelFlowDrumPatternRow.vue'
import type { StrudelFlowDrumRow } from '../../types'

const mountRow = (row: StrudelFlowDrumRow) =>
  mount(StrudelFlowDrumPatternRow, {
    props: { row, rowNumber: 1, soundGroups: [], showText: false }
  })

const KICK_WITH_DELAY: StrudelFlowDrumRow = {
  sound: 'bd',
  steps: [],
  modifiers: {},
  pattern: 'bd ~ bd ~',
  level: '.9',
  extras: '.delay(.3)'
}

describe('StrudelFlowDrumPatternRow knobs', () => {
  it('adds a knob chosen from the list as a call after the existing ones', async () => {
    // Arrange
    const wrapper = mountRow(KICK_WITH_DELAY)
    await wrapper.get('button[aria-label="Add a knob"]').trigger('click')

    // Act
    const room = wrapper.findAll('[role="menuitem"]').find((item) => item.text() === 'Room')
    await room?.trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([[{ extras: '.delay(.3).room(0)' }]])
  })

  it('removes a knob with its x and keeps the others', async () => {
    // Arrange
    const wrapper = mountRow({ ...KICK_WITH_DELAY, extras: '.delay(.3).room(.2)' })

    // Act
    await wrapper.get('button[aria-label="Remove Delay knob"]').trigger('click')

    // Assert
    expect(wrapper.emitted('update')).toEqual([[{ extras: '.room(.2)' }]])
  })
})
