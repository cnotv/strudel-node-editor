import { describe, expect, it } from 'vitest'
import { BUILT_IN_MACHINES } from './builtInMachines'
import { compileMachinePattern } from './compileMachine'
import type { MachineDefinition } from './types'

const findMachine = (id: string): MachineDefinition => {
  const machine = BUILT_IN_MACHINES.find((candidate) => candidate.id === id)
  if (machine === undefined) {
    throw new Error(`missing built-in machine ${id}`)
  }
  return machine
}

describe('Piano machine', () => {
  it('plays gm_piano and chains clip, room, delay and level in faceplate order', () => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('piano'), {}, '')

    // Assert
    expect(machineCode).toBe(
      'note("c4 ~ ~ ~ ~ c4 ~ ~ e4 ~ ~ ~ g4 ~ ~ ~").s("gm_piano").clip(0.8).room(0.35).delay(0.3).gain(0.6)'
    )
  })
})

describe('Riser and roll machine', () => {
  it('stacks a noise row and a snare roll row under one high-pass, decay and level', () => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findMachine('riser-and-roll'), {}, '')

    // Assert
    expect(machineCode).toBe(
      `stack(s("${Array(16).fill('white').join(' ')}"), s("${[...Array(8).fill('~'), ...Array(8).fill('sd')].join(' ')}")).hpf(400).decay(0.08).gain(0.2)`
    )
  })
})
