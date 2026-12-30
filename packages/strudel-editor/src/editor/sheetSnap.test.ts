import { describe, expect, it } from 'vitest'
import { otherSheetSnap, settleSheet, shareAfterDrag, sheetShareOf } from './sheetSnap'

describe('sheetShareOf', () => {
  it('gives half the screen at the half stop and most of it at the full stop', () => {
    // Act
    const shares = [sheetShareOf('half'), sheetShareOf('full')]

    // Assert
    expect(shares).toEqual([0.5, 0.9])
  })
})

describe('shareAfterDrag', () => {
  it.each([
    [0.5, 600, 500, 1000, 0.6],
    [0.5, 600, 700, 1000, 0.4],
    [0.5, 600, 0, 1000, 0.9],
    [0.5, 600, 1600, 1000, 0]
  ])(
    'from %s, a finger from %s to %s on %s pixels gives %s',
    (start, from, to, height, expected) => {
      // Act
      const share = shareAfterDrag(start, from, to, height)

      // Assert
      expect(share).toBeCloseTo(expected)
    }
  )
})

describe('settleSheet', () => {
  it.each([
    [0.1, 'closed'],
    [0.24, 'closed'],
    [0.3, 'half'],
    [0.5, 'half'],
    [0.69, 'half'],
    [0.71, 'full'],
    [0.9, 'full']
  ] as const)('rests a sheet released at %s as %s', (share, expected) => {
    // Act
    const settled = settleSheet(share)

    // Assert
    expect(settled).toBe(expected)
  })
})

describe('otherSheetSnap', () => {
  it('swaps between the two stops', () => {
    // Act
    const swapped = [otherSheetSnap('half'), otherSheetSnap('full')]

    // Assert
    expect(swapped).toEqual(['full', 'half'])
  })
})
