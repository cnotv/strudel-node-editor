import { describe, expect, it } from 'vitest'
import { compileMachinePattern } from './compileMachine'
import { BUILT_IN_MACHINES } from './builtInMachines'
import type { MachineDefinition } from './types'

const findMachine = (id: string): MachineDefinition => {
  const machine = BUILT_IN_MACHINES.find((candidate) => candidate.id === id)
  if (machine === undefined) {
    throw new Error(`missing built-in machine ${id}`)
  }
  return machine
}

describe('compileMachinePattern', () => {
  it.each([
    [{ cutoff: 1500, resonance: 1 }, 's("bd sd").lpf(1500).lpq(1)'],
    [{ cutoff: 20, resonance: 0.1 }, 's("bd sd").lpf(20).lpq(0.1)'],
    [{ cutoff: 20000, resonance: 20 }, 's("bd sd").lpf(20000).lpq(20)'],
    [{ cutoff: 433.456, resonance: 7.777 }, 's("bd sd").lpf(433.46).lpq(7.78)']
  ])('writes the code the Filter node always wrote for %j', (values, expectedCode) => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('filter'), values, 's("bd sd")')

    // Assert
    expect(machineCode).toBe(expectedCode)
  })

  it.each([
    [{ mix: 0.5, time: 0.25, feedback: 0.4 }, '.delay(0.5).delaytime(0.25).delayfeedback(0.4)'],
    [{ mix: 0, time: 0, feedback: 0 }, '.delay(0).delaytime(0).delayfeedback(0)'],
    [{ mix: 1, time: 1, feedback: 1 }, '.delay(1).delaytime(1).delayfeedback(1)'],
    [
      { mix: 0.333, time: 0.125, feedback: 0.876 },
      '.delay(0.33).delaytime(0.13).delayfeedback(0.88)'
    ]
  ])('writes the code the Delay node always wrote for %j', (values, expectedCalls) => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('delay'), values, 'note("c3 e3")')

    // Assert
    expect(machineCode).toBe(`note("c3 e3")${expectedCalls}`)
  })

  it('writes nothing while nothing is cabled in', () => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('filter'), {}, '')

    // Assert
    expect(machineCode).toBe('')
  })

  it('falls back to each control default when a value is missing', () => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('filter'), {}, 's("bd")')

    // Assert
    expect(machineCode).toBe('s("bd").lpf(1500).lpq(1)')
  })

  it.each([
    [{ cutoff: 5, resonance: 1 }, 's("bd").lpf(20).lpq(1)'],
    [{ cutoff: 99999, resonance: 100 }, 's("bd").lpf(20000).lpq(20)']
  ])('keeps %j inside the control range', (values, expectedCode) => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('filter'), values, 's("bd")')

    // Assert
    expect(machineCode).toBe(expectedCode)
  })
})
