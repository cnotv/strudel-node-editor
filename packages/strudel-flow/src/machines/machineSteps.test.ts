import { describe, expect, it } from 'vitest'
import { machineStepKey, nextMachineStepState, readMachineRowSteps } from './machineSteps'
import type { MachineSequencerRow } from './types'

const kickRow: MachineSequencerRow = {
  id: 'kick',
  label: 'Kick',
  functionName: 's',
  tokens: ['bd'],
  defaultSteps: [1, 0, 0, 0]
}

const bassRow: MachineSequencerRow = {
  id: 'bass',
  label: 'Bass',
  functionName: 'note',
  tokens: ['c2', 'c3'],
  defaultSteps: [1, 2]
}

describe('machine steps', () => {
  it('stores a step under its row and position', () => {
    expect(machineStepKey('kick', 4)).toBe('kick.4')
  })

  it('reads the default steps when nothing is stored', () => {
    expect(readMachineRowSteps(kickRow, 4, {})).toEqual([1, 0, 0, 0])
  })

  it('pads a short default with silence', () => {
    expect(readMachineRowSteps(bassRow, 4, {})).toEqual([1, 2, 0, 0])
  })

  it('repairs stored steps that are fractional or out of range', () => {
    const values = { 'bass.0': 7, 'bass.1': -3, 'bass.2': 1.5, 'bass.3': 2 }

    expect(readMachineRowSteps(bassRow, 4, values)).toEqual([2, 0, 0, 2])
  })

  it('cycles a one-token row between off and on', () => {
    expect(nextMachineStepState(kickRow, 0)).toBe(1)
    expect(nextMachineStepState(kickRow, 1)).toBe(0)
  })

  it('cycles a two-token row through off, low, high', () => {
    expect([0, 1, 2].map((state) => nextMachineStepState(bassRow, state))).toEqual([1, 2, 0])
  })
})
