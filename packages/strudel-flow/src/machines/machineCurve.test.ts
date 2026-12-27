import { describe, expect, it } from 'vitest'
import { machinePositionToValue, machineValueToPosition, snapMachineValue } from './machineCurve'

describe('machine curves', () => {
  it.each([
    ['linear', 0, 20, 20],
    ['linear', 1, 20, 20000],
    ['log', 0, 20, 20],
    ['log', 1, 20, 20000]
  ] as const)('maps the %s knob end %s to the range end', (curve, position, min, expected) => {
    // Arrange
    const max = 20000
    const reference = { min, max, curve }

    // Act
    const value = machinePositionToValue(reference, position)

    // Assert
    expect(value).toBeCloseTo(position === 0 ? min : expected, 5)
  })

  it('puts the log midpoint at the geometric mean, so cutoff feels even', () => {
    // Arrange / Act
    const value = machinePositionToValue({ min: 20, max: 20000, curve: 'log' }, 0.5)

    // Assert
    expect(value).toBeCloseTo(Math.sqrt(20 * 20000), 3)
  })

  it.each([
    ['linear', 20, 20000, 5000],
    ['log', 20, 20000, 5000],
    ['log', 0.1, 20, 1]
  ] as const)('round-trips a %s value', (curve, min, max, value) => {
    // Arrange
    const reference = { min, max, curve }

    // Act
    const roundTripped = machinePositionToValue(reference, machineValueToPosition(reference, value))

    // Assert
    expect(roundTripped).toBeCloseTo(value, 5)
  })

  it('clamps positions and values that are out of range', () => {
    // Arrange
    const reference = { min: 0, max: 1, curve: 'linear' } as const

    // Act / Assert
    expect(machinePositionToValue(reference, 2)).toBe(1)
    expect(machineValueToPosition(reference, -4)).toBe(0)
  })
})

describe('snapMachineValue', () => {
  it.each([
    [{ min: 20, max: 20000, step: 1 }, 433.456, 433],
    [{ min: 0, max: 1, step: 0.01 }, 0.333333, 0.33],
    [{ min: 0.1, max: 20, step: 0.1 }, 7.7777, 7.8],
    [{ min: 0, max: 1, step: 0.01 }, 1.4, 1],
    [{ min: 20, max: 20000, step: 1 }, 3, 20]
  ])('snaps %j value %s to %s', (control, value, expected) => {
    // Arrange / Act
    const snapped = snapMachineValue(control, value)

    // Assert
    expect(snapped).toBe(expected)
  })
})
