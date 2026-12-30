import { describe, expect, it } from 'vitest'
import {
  describeLoopRegion,
  keepRegionWithin,
  loopRegionFromDrag,
  regionJumpTarget
} from './loopRegion'

describe('loopRegionFromDrag', () => {
  it('rounds a drag out to the whole bars it touched', () => {
    // Act
    const region = loopRegionFromDrag(0.26, 0.55, 8)

    // Assert
    expect(region).toEqual({ start: 2, end: 5 })
  })

  it('reads a drag to the left the same as one to the right', () => {
    // Act
    const backwards = loopRegionFromDrag(0.55, 0.26, 8)

    // Assert
    expect(backwards).toEqual(loopRegionFromDrag(0.26, 0.55, 8))
  })

  it('makes a click a one bar loop', () => {
    // Act
    const region = loopRegionFromDrag(0.5, 0.5, 8)

    // Assert
    expect(region).toEqual({ start: 4, end: 5 })
  })

  it('keeps a drag past either edge inside the song', () => {
    // Act
    const region = loopRegionFromDrag(-0.3, 1.4, 8)

    // Assert
    expect(region).toEqual({ start: 0, end: 8 })
  })
})

describe('keepRegionWithin', () => {
  it.each([
    [{ start: 2, end: 4 }, 8, { start: 2, end: 4 }],
    [{ start: 2, end: 9 }, 8, null],
    [{ start: 0, end: 8 }, 8, null],
    [null, 8, null]
  ])('keeps %j in %s bars as %j', (region, bars, expected) => {
    // Act
    const kept = keepRegionWithin(region, bars)

    // Assert
    expect(kept).toEqual(expected)
  })
})

describe('regionJumpTarget', () => {
  const region = { start: 2, end: 4 }

  it.each([
    [2, null],
    [3.99, null],
    [4, 2],
    [0.5, 2],
    [7, 2]
  ])('at cycle %s jumps to %s', (songCycle, expected) => {
    // Act
    const target = regionJumpTarget(region, songCycle)

    // Assert
    expect(target).toBe(expected)
  })
})

describe('describeLoopRegion', () => {
  it('counts bars from 1', () => {
    // Assert
    expect(describeLoopRegion({ start: 2, end: 5 })).toBe('Bars 3 to 5')
    expect(describeLoopRegion({ start: 2, end: 3 })).toBe('Bar 3')
  })
})
