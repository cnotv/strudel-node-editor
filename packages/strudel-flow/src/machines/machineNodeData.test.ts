import { describe, expect, it } from 'vitest'
import {
  createStrudelFlowMachineData,
  migrateLegacyMachineNode,
  readStrudelFlowMachineData
} from './machineNodeData'

describe('createStrudelFlowMachineData', () => {
  it.each([
    ['filter', { cutoff: 1500, resonance: 1 }],
    ['delay', { mix: 0.5, time: 0.25, feedback: 0.4 }]
  ])('starts a %s node on each control default', (machineId, values) => {
    // Arrange / Act
    const data = createStrudelFlowMachineData(machineId)

    // Assert
    expect(data).toEqual({ kind: 'machine', machineId, values })
  })
})

describe('readStrudelFlowMachineData', () => {
  it('keeps stored values that are inside the range', () => {
    // Arrange / Act
    const data = readStrudelFlowMachineData({
      machineId: 'filter',
      values: { cutoff: 800, resonance: 4 }
    })

    // Assert
    expect(data?.values).toEqual({ cutoff: 800, resonance: 4 })
  })

  it.each([
    [
      { cutoff: 99999, resonance: -3 },
      { cutoff: 20000, resonance: 0.1 }
    ],
    [{ cutoff: 'loud' }, { cutoff: 1500, resonance: 1 }],
    [undefined, { cutoff: 1500, resonance: 1 }],
    [
      { cutoff: 900, unknown: 5 },
      { cutoff: 900, resonance: 1 }
    ]
  ])('repairs stored values %j', (stored, expected) => {
    // Arrange / Act
    const data = readStrudelFlowMachineData({ machineId: 'filter', values: stored })

    // Assert
    expect(data?.values).toEqual(expected)
  })

  it.each([[{}], [{ machineId: 4 }], [{ machineId: '' }]])(
    'drops a node that names no machine: %j',
    (raw) => {
      // Arrange / Act
      const data = readStrudelFlowMachineData(raw)

      // Assert
      expect(data).toBeNull()
    }
  )
})

describe('migrateLegacyMachineNode', () => {
  it.each([
    [
      { kind: 'filter', cutoff: 800, resonance: 4 },
      { kind: 'machine', machineId: 'filter', values: { cutoff: 800, resonance: 4 } }
    ],
    [
      { kind: 'delay', mix: 0.2, time: 0.5, feedback: 0.9 },
      { kind: 'machine', machineId: 'delay', values: { mix: 0.2, time: 0.5, feedback: 0.9 } }
    ]
  ])('turns a stored %j node into a machine node', (stored, expected) => {
    // Arrange / Act
    const migrated = migrateLegacyMachineNode(stored)

    // Assert
    expect(migrated).toEqual(expected)
  })

  it('leaves any other node as it was stored', () => {
    // Arrange
    const stored = { kind: 'slow', amount: 0.5 }

    // Act
    const migrated = migrateLegacyMachineNode(stored)

    // Assert
    expect(migrated).toBe(stored)
  })
})

describe('machine nodes with steps', () => {
  it('starts a drum machine on its default pattern as well as its knobs', () => {
    // Arrange / Act
    const data = createStrudelFlowMachineData('drum-machine')

    // Assert
    expect(data.values).toMatchObject({ tone: 12000, level: 0.4, 'kick.0': 1, 'kick.1': 0 })
    expect(Object.keys(data.values)).toHaveLength(2 + 1 + 4 * 16)
  })

  it('keeps stored steps and repairs a stored step that is out of range', () => {
    // Arrange
    const stored = { machineId: 'acid-bass', values: { 'bass.0': 0, 'bass.1': 9, 'bass.2': 'x' } }

    // Act
    const data = readStrudelFlowMachineData(stored)

    // Assert
    expect(data?.values['bass.0']).toBe(0)
    expect(data?.values['bass.1']).toBe(2)
    expect(data?.values['bass.2']).toBe(1)
  })
})

describe('migrating the other legacy effect nodes', () => {
  it.each([
    ['space', { room: 0.3, roomSize: 5 }, { room: 0.3, roomSize: 5 }],
    ['gain', { gain: 0.5 }, { gain: 0.5 }],
    ['level', { pan: 0.2, postgain: 1.5 }, { pan: 0.2, postgain: 1.5 }],
    ['envelope', { attack: 0.5, release: 1 }, { attack: 0.5, release: 1 }]
  ])('keeps the knob positions of a stored %s node', (kind, stored, expected) => {
    // Arrange / Act
    const migrated = migrateLegacyMachineNode({ kind, ...stored })
    const data = readStrudelFlowMachineData(migrated)

    // Assert
    expect(data?.machineId).toBe(kind)
    expect(data?.values).toMatchObject(expected)
  })

  it('keeps a node whose machine is gone, with its numbers, so the patch is not lost', () => {
    // Arrange / Act
    const data = readStrudelFlowMachineData({
      machineId: 'user-deleted',
      values: { 'lpf-1': 900, bad: 'text' }
    })

    // Assert
    expect(data).toEqual({
      kind: 'machine',
      machineId: 'user-deleted',
      values: { 'lpf-1': 900 }
    })
  })
})
