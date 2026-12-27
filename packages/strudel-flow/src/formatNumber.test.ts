import { describe, expect, it } from 'vitest'
import { formatStrudelFlowNumber } from './formatNumber'

describe('formatStrudelFlowNumber', () => {
  it.each([
    [1200.456, 1200.46],
    [0.004, 0],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0]
  ])('writes %s as %s', (value, expectedValue) => {
    // Arrange / Act
    const formattedValue = formatStrudelFlowNumber(value)

    // Assert
    expect(formattedValue).toBe(expectedValue)
  })
})
