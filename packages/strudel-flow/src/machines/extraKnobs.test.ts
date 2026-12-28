import { describe, expect, it } from 'vitest'
import { compileMachinePattern } from './compileMachine'
import { findMachine } from './findMachine'
import {
  addMachineExtra,
  listMachineExtraChoices,
  readMachineExtras,
  removeMachineExtra
} from './extraKnobs'
import { readStrudelFlowMachineData } from './machineNodeData'

describe('extra knobs on a machine', () => {
  it('adds a knob on its default and removes it again', () => {
    // Arrange
    const values = { gain: 0.5 }

    // Act
    const added = addMachineExtra(values, 'room')
    const removed = removeMachineExtra(added, 'room')

    // Assert
    expect(readMachineExtras(added)).toEqual([{ name: 'room', value: 0 }])
    expect(removed).toEqual({ gain: 0.5 })
  })

  it('offers only the knobs the machine does not have yet', () => {
    // Act
    const choices = listMachineExtraChoices({ 'extra.room': 0.3 })

    // Assert
    expect(choices.map((choice) => choice.name)).not.toContain('room')
    expect(choices.map((choice) => choice.name)).toContain('delay')
  })

  it('writes each extra as a call after the machine own calls', () => {
    // Arrange
    const gain = findMachine('gain')
    const values = { gain: 0.5, 'extra.room': 0.25 }

    // Act
    const code = compileMachinePattern(gain, values, 's("bd")')

    // Assert
    expect(code).toBe('s("bd").gain(0.5).room(0.25)')
  })

  it('keeps the extras of a stored machine node and drops any the editor does not know', () => {
    // Act
    const data = readStrudelFlowMachineData({
      machineId: 'gain',
      values: { gain: 0.5, 'extra.room': 0.25, 'extra.nonsense': 1 }
    })

    // Assert
    expect(data?.values['extra.room']).toBe(0.25)
    expect(data?.values['extra.nonsense']).toBeUndefined()
  })
})
