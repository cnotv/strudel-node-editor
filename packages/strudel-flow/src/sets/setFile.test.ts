import { describe, expect, it } from 'vitest'
import { readSetFile, readUserSets, writeSetFile } from './setFile'
import { BUILT_IN_MACHINES } from '../machines/builtInMachines'

const KNOWN = new Set(['lpf', 'lpq', 'gain', 'delay', 'delaytime', 'delayfeedback'])
const FILTER = BUILT_IN_MACHINES.find((machine) => machine.id === 'filter')
const MY_MACHINE = { ...FILTER, id: 'user-tone', name: 'Tone' }

describe('set files', () => {
  it('round trips machines through a file', () => {
    // Arrange
    const text = writeSetFile({ machines: [MY_MACHINE as never], racks: [] })

    // Act
    const result = readSetFile(text, KNOWN)

    // Assert
    expect(result.ok && result.sets.machines.map((machine) => machine.id)).toEqual(['user-tone'])
  })

  it.each([
    ['not json', 'oops'],
    ['another format', JSON.stringify({ format: 'something-else' })],
    ['no usable set', JSON.stringify({ format: 'strudel-sets', machines: [], racks: [] })]
  ])('refuses %s', (_label, text) => {
    expect(readSetFile(text, KNOWN).ok).toBe(false)
  })

  it('refuses a file that is too large', () => {
    expect(readSetFile(' '.repeat(400_000), KNOWN)).toEqual({
      ok: false,
      error: 'This file is too large to be a set.'
    })
  })

  it('leaves out a machine that binds a knob to a function Strudel does not have', () => {
    // Arrange
    const bad = {
      ...MY_MACHINE,
      sections: [
        {
          title: 'Tone',
          controls: [{ ...FILTER?.sections[0]?.controls[0], functionName: 'constructor' }]
        }
      ]
    }

    // Act
    const sets = readUserSets({ machines: [bad, MY_MACHINE] }, KNOWN)

    // Assert
    expect(sets.machines.map((machine) => machine.id)).toEqual(['user-tone'])
  })

  it('leaves out a rack from a file when it holds a node that writes raw text into code', () => {
    // Arrange
    const rackWith = (kind: string, extra: object) => ({
      id: 'rack-1',
      name: 'Rack',
      nodes: [
        { id: 'a-1', type: 'strudel', position: { x: 0, y: 0 }, data: { kind, ...extra } },
        {
          id: 'machine-1',
          type: 'strudel',
          position: { x: 0, y: 0 },
          data: { kind: 'machine', machineId: 'filter', values: {} }
        }
      ],
      edges: []
    })
    const file = JSON.stringify({
      format: 'strudel-sets',
      version: 1,
      machines: [],
      racks: [rackWith('code', { code: 'alert(1)' })]
    })

    // Act
    const result = readSetFile(file, KNOWN)

    // Assert
    expect(result.ok).toBe(false)
  })
})
