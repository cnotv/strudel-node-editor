import { describe, expect, it } from 'vitest'
import { tuneString } from './tuner'

describe('tuneString', () => {
  it('finds an open A in tune', () => {
    expect(tuneString(55)).toEqual({ stringIndex: 1, stringName: 'A1', cents: 0 })
  })

  it.each([
    ['a flat low E', 40.5, 0, -30],
    ['a sharp G', 99.5, 3, 26]
  ])('reads %s', (_description, frequency, stringIndex, roughCents) => {
    const tuning = tuneString(frequency)
    expect(tuning.stringIndex).toBe(stringIndex)
    expect(Math.abs(tuning.cents - roughCents)).toBeLessThan(2)
  })

  it('follows another tuning reference', () => {
    expect(tuneString(54.375, 435).cents).toBeCloseTo(0, 1)
  })
})

describe('tuneString on a guitar', () => {
  it('names the nearest open guitar string', () => {
    expect(tuneString(329.63, 440, 'guitar')).toMatchObject({ stringIndex: 5, stringName: 'E4' })
  })
})
