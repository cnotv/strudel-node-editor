import { describe, expect, it } from 'vitest'
import { readStoredStep, stepAlong } from './timelineZoom'

const steps = [0.5, 1, 2, 4]

describe('stepAlong', () => {
  it.each([
    [1, 1, 2],
    [1, -1, 0.5],
    [4, 1, 4],
    [0.5, -1, 0.5],
    [3, 1, 1]
  ] as const)('from %s going %s lands on %s', (current, direction, expected) => {
    // Act
    const next = stepAlong(steps, current, direction)

    // Assert
    expect(next).toBe(expected)
  })
})

describe('readStoredStep', () => {
  it.each([
    ['2', 2],
    ['3', 1],
    ['nope', 1],
    [null, 1]
  ])('reads %j as %s', (stored, expected) => {
    // Act
    const step = readStoredStep(steps, stored, 1)

    // Assert
    expect(step).toBe(expected)
  })
})
