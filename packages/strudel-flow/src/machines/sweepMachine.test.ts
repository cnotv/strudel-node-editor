import { describe, expect, it } from 'vitest'
import { parseStrudelFlowCode } from '../parseStrudelFlowCode'
import { BUILT_IN_MACHINES } from './builtInMachines'
import { compileMachinePattern } from './compileMachine'
import type { MachineDefinition } from './types'

const findSweep = (): MachineDefinition => {
  const machine = BUILT_IN_MACHINES.find((candidate) => candidate.id === 'sweep')
  if (machine === undefined) {
    throw new Error('missing built-in machine sweep')
  }
  return machine
}

const machineIdsOf = (code: string): string[] =>
  (parseStrudelFlowCode(code)?.nodes ?? []).flatMap((node) =>
    node.data.kind === 'machine' ? [node.data.machineId] : [node.data.kind]
  )

describe('Sweep machine', () => {
  it('writes one call that moves over time, from the bass sweep by default', () => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findSweep(), {}, 'note("c1")')

    // Assert
    expect(machineCode).toBe('note("c1").lpf(sine.range(250, 700).slow(16))')
  })

  it('writes the target, shape, range and length that the knobs choose', () => {
    // Arrange
    const values = { target: 1, shape: 1, low: 500, high: 8000, bars: 8 }

    // Act
    const machineCode = compileMachinePattern(findSweep(), values, 's("white*16")')

    // Assert
    expect(machineCode).toBe('s("white*16").hpf(saw.range(500, 8000).slow(8))')
  })

  it('writes nothing while nothing is cabled in', () => {
    // Arrange / Act
    const machineCode = compileMachinePattern(findSweep(), {}, '')

    // Assert
    expect(machineCode).toBe('')
  })

  it.each([
    'note("c1").lpf(sine.range(250, 700).slow(16))',
    'note("c1").hpf(saw.range(500, 8000).slow(8))',
    'note("c1").gain(tri.range(0.1, 0.9).slow(4))'
  ])('reads %s back as a Sweep node', (code) => {
    // Arrange / Act
    const machineIds = machineIdsOf(`$: ${code}`)

    // Assert
    expect(machineIds).toEqual(['notes', 'sweep'])
  })

  it('keeps the values it read, so the code round-trips', () => {
    // Arrange
    const code = 'note("c1").hpf(saw.range(500, 8000).slow(8))'

    // Act
    const node = parseStrudelFlowCode(`$: ${code}`)?.nodes.find(
      (candidate) => candidate.data.kind === 'machine'
    )

    // Assert
    expect(node?.data.kind === 'machine' ? node.data.values : null).toMatchObject({
      target: 1,
      shape: 1,
      low: 500,
      high: 8000,
      bars: 8
    })
  })

  it('does not take a lone slow call for a Sweep', () => {
    // Arrange / Act
    const machineIds = machineIdsOf('$: note("c1").slow(4)')

    // Assert
    expect(machineIds).not.toContain('sweep')
  })
})
