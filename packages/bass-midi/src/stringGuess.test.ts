import { describe, expect, it } from 'vitest'
import {
  buildStringModel,
  guessStringPosition,
  predictInharmonicity,
  stringCalibrationSteps
} from './stringGuess'
import type { StringMeasurement } from './types'

const OPEN_STRING_INHARMONICITY = [2.5e-4, 1.0e-4, 4.0e-5, 1.6e-5]

const idealMeasurements: StringMeasurement[] = stringCalibrationSteps().map((step) => ({
  ...step,
  inharmonicity: OPEN_STRING_INHARMONICITY[step.stringIndex] * 2 ** (step.fret / 6)
}))

describe('stringCalibrationSteps', () => {
  it('asks for each open string and its 12th fret, low string first', () => {
    expect(stringCalibrationSteps().slice(0, 3)).toEqual([
      { stringIndex: 0, fret: 0 },
      { stringIndex: 0, fret: 12 },
      { stringIndex: 1, fret: 0 }
    ])
    expect(stringCalibrationSteps()).toHaveLength(8)
  })
})

describe('buildStringModel', () => {
  it('needs every open string', () => {
    expect(buildStringModel(idealMeasurements.filter((step) => step.stringIndex !== 3))).toBeNull()
  })

  it('follows the measured growth from the open string to the 12th fret', () => {
    const model = buildStringModel(idealMeasurements)
    expect(model).not.toBeNull()
    expect(predictInharmonicity(model!, { stringIndex: 0, fret: 17 })).toBeCloseTo(
      2.5e-4 * 2 ** (17 / 6),
      7
    )
  })

  it('assumes B quadruples by the 12th fret when only the open string was plucked', () => {
    const model = buildStringModel(idealMeasurements.filter((step) => step.fret === 0))
    expect(predictInharmonicity(model!, { stringIndex: 1, fret: 12 })).toBeCloseTo(4e-4, 7)
  })
})

describe('guessStringPosition', () => {
  const model = buildStringModel(idealMeasurements)!

  it.each([
    ['E17', 2.5e-4 * 2 ** (17 / 6), { stringIndex: 0, fret: 17 }],
    ['A12', 4e-4, { stringIndex: 1, fret: 12 }],
    ['D7', 4e-5 * 2 ** (7 / 6), { stringIndex: 2, fret: 7 }],
    ['G2', 1.6e-5 * 2 ** (2 / 6), { stringIndex: 3, fret: 2 }]
  ])('tells A2 played at %s from the same pitch elsewhere', (_label, inharmonicity, position) => {
    const guess = guessStringPosition(45, inharmonicity, model)
    expect(guess?.position).toEqual(position)
    expect(guess?.confidence).toBeGreaterThan(0.9)
  })

  it('stays confident when the measurement is off by a third', () => {
    expect(guessStringPosition(45, 4e-4 * 1.33, model)?.position).toEqual({
      stringIndex: 1,
      fret: 12
    })
  })

  it.each([
    ['no measurement', 0],
    ['a value halfway between two strings', Math.sqrt(4e-4 * 4e-5 * 2 ** (7 / 6))]
  ])('falls back to the lowest string for %s', (_label, inharmonicity) => {
    expect(guessStringPosition(45, inharmonicity, model)).toEqual({
      position: { stringIndex: 0, fret: 17 },
      confidence: 0
    })
  })

  it('is certain when only one string reaches the note', () => {
    expect(guessStringPosition(28, 0, model)).toEqual({
      position: { stringIndex: 0, fret: 0 },
      confidence: 1
    })
  })

  it('has no guess for a note off the neck', () => {
    expect(guessStringPosition(20, 1e-4, model)).toBeNull()
  })
})

describe('on a guitar', () => {
  const measurements = stringCalibrationSteps('guitar').map((position) => ({
    ...position,
    inharmonicity: 1e-5 * (6 - position.stringIndex) * (position.fret === 0 ? 1 : 4)
  }))

  it('asks for two plucks on each of the six strings', () => {
    expect(measurements).toHaveLength(12)
  })

  it('guesses the string from its calibrated inharmonicity', () => {
    const model = buildStringModel(measurements, 'guitar')!
    const position = { stringIndex: 4, fret: 5 }

    const guess = guessStringPosition(64, predictInharmonicity(model, position), model, 'guitar')

    expect(guess?.position).toEqual(position)
  })
})
