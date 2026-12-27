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

  it('plays a drum machine on its default pattern, ignoring any input', () => {
    // Arrange / Act
    const drumCode = compileMachinePattern(findMachine('drum-machine'), {}, '')

    // Assert
    expect(drumCode).toBe(
      'stack(' +
        's("bd ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~"), ' +
        's("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~"), ' +
        's("hh ~ hh ~ hh ~ hh ~ hh ~ hh ~ hh ~ hh ~"), ' +
        's("~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ cp")' +
        ').lpf(12000).gain(0.9)'
    )
  })

  it('writes the steps a user switched on', () => {
    // Arrange
    const values = { 'kick.0': 0, 'kick.1': 1, 'snare.4': 0, 'snare.5': 1 }

    // Act
    const drumCode = compileMachinePattern(findMachine('drum-machine'), values, '')

    // Assert
    expect(drumCode).toContain('s("~ bd ~ ~ bd ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~")')
    expect(drumCode).toContain('s("~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ sd ~ ~ ~")')
  })

  it('writes a bass line as notes through its sound, then its knobs', () => {
    // Arrange / Act
    const bassCode = compileMachinePattern(findMachine('acid-bass'), { 'bass.1': 2 }, '')

    // Assert
    expect(bassCode).toBe(
      'note("c2 c3 c2 c2 ~ c2 ~ c3 c2 ~ c2 ~ c3 ~ c2 ~").s("sawtooth")' +
        '.lpf(700).lpq(12).release(0.15).gain(0.8)'
    )
  })
})
