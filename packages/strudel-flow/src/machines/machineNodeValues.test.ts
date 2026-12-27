import { describe, expect, it } from 'vitest'
import {
  applyDelayValue,
  applyFilterValue,
  readDelayValues,
  readFilterValues
} from './machineNodeValues'

describe('Filter node values', () => {
  it('reads the knob values from the node data', () => {
    // Arrange / Act
    const values = readFilterValues({ kind: 'filter', cutoff: 800, resonance: 4 })

    // Assert
    expect(values).toEqual({ cutoff: 800, resonance: 4 })
  })

  it.each([
    ['cutoff', 900, { kind: 'filter', cutoff: 900, resonance: 4 }],
    ['resonance', 9, { kind: 'filter', cutoff: 800, resonance: 9 }],
    ['unknown', 1, { kind: 'filter', cutoff: 800, resonance: 4 }]
  ])('writes the %s knob back into the node data', (controlId, value, expected) => {
    // Arrange
    const data = { kind: 'filter', cutoff: 800, resonance: 4 } as const

    // Act
    const updated = applyFilterValue(data, controlId, value)

    // Assert
    expect(updated).toEqual(expected)
  })
})

describe('Delay node values', () => {
  it('reads the knob values from the node data', () => {
    // Arrange / Act
    const values = readDelayValues({ kind: 'delay', mix: 0.5, time: 0.25, feedback: 0.4 })

    // Assert
    expect(values).toEqual({ mix: 0.5, time: 0.25, feedback: 0.4 })
  })

  it.each([
    ['mix', 0.1, { kind: 'delay', mix: 0.1, time: 0.25, feedback: 0.4 }],
    ['time', 0.5, { kind: 'delay', mix: 0.5, time: 0.5, feedback: 0.4 }],
    ['feedback', 0.9, { kind: 'delay', mix: 0.5, time: 0.25, feedback: 0.9 }],
    ['unknown', 1, { kind: 'delay', mix: 0.5, time: 0.25, feedback: 0.4 }]
  ])('writes the %s knob back into the node data', (controlId, value, expected) => {
    // Arrange
    const data = { kind: 'delay', mix: 0.5, time: 0.25, feedback: 0.4 } as const

    // Act
    const updated = applyDelayValue(data, controlId, value)

    // Assert
    expect(updated).toEqual(expected)
  })
})
