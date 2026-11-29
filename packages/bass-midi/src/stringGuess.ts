import {
  BASS_OPEN_STRING_MIDI,
  IDEAL_INHARMONICITY_GROWTH_PER_FRET,
  MIN_STRING_GUESS_CONFIDENCE,
  STRING_CALIBRATION_FRETS
} from './config'
import { fretPositions, lowestStringPosition } from './fretboard'
import type {
  FretPosition,
  StringGuess,
  StringInharmonicity,
  StringMeasurement,
  StringModel
} from './types'

/**
 * The plucks a string calibration asks for, in order: each open string and its 12th fret.
 * @returns One position per pluck, low string first.
 */
export const stringCalibrationSteps = (): FretPosition[] =>
  BASS_OPEN_STRING_MIDI.flatMap((_openStringMidi, stringIndex) =>
    STRING_CALIBRATION_FRETS.map((fret) => ({ stringIndex, fret }))
  )

const fitString = (measurements: StringMeasurement[]): StringInharmonicity | null => {
  const open = measurements.find((measurement) => measurement.fret === 0)
  if (!open) return null
  const stopped = measurements.find((measurement) => measurement.fret > 0)
  return {
    openInharmonicity: open.inharmonicity,
    growthPerFret: stopped
      ? Math.log(stopped.inharmonicity / open.inharmonicity) / stopped.fret
      : IDEAL_INHARMONICITY_GROWTH_PER_FRET
  }
}

/**
 * Models each string's inharmonicity along the neck from calibration plucks. B grows
 * exponentially with the fret as the sounding length shrinks; the open and 12th-fret plucks
 * fix the curve, and the ideal stiff-string growth stands in when only the open one was played.
 * @param measurements Calibration plucks with the inharmonicity each note off reported.
 * @returns One curve per string, or null until every open string has been measured.
 */
export const buildStringModel = (measurements: StringMeasurement[]): StringModel | null => {
  const valid = measurements.filter((measurement) => measurement.inharmonicity > 0)
  const strings = BASS_OPEN_STRING_MIDI.map((_openStringMidi, stringIndex) =>
    fitString(valid.filter((measurement) => measurement.stringIndex === stringIndex))
  )
  return strings.every((string): string is StringInharmonicity => string !== null) ? strings : null
}

/**
 * The inharmonicity a calibrated bass should show at one position.
 * @param model Curves from `buildStringModel`.
 * @param position Where the note is played.
 * @returns The predicted B.
 */
export const predictInharmonicity = (model: StringModel, { stringIndex, fret }: FretPosition) =>
  model[stringIndex].openInharmonicity * Math.exp(model[stringIndex].growthPerFret * fret)

/**
 * Which string a note was played on, from the inharmonicity measured while it sounded: the
 * position whose predicted B is closest on a log scale. Falls back to the lowest string, with
 * confidence 0, when the note was too short to measure or sits between two strings.
 * @param midiNote MIDI note number.
 * @param inharmonicity B from the note off; 0 when unmeasured.
 * @param model Curves from `buildStringModel`.
 * @returns The guess, or null when no string reaches the note.
 */
export const guessStringPosition = (
  midiNote: number,
  inharmonicity: number,
  model: StringModel
): StringGuess | null => {
  const positions = fretPositions(midiNote)
  const fallback = lowestStringPosition(midiNote)
  if (!fallback) return null
  if (positions.length === 1) return { position: fallback, confidence: 1 }
  if (!(inharmonicity > 0)) return { position: fallback, confidence: 0 }
  const [best, second] = positions
    .map((position) => ({
      position,
      distance: Math.abs(Math.log(inharmonicity / predictInharmonicity(model, position)))
    }))
    .toSorted((left, right) => left.distance - right.distance)
  const confidence = (second.distance - best.distance) / (second.distance + best.distance)
  return confidence >= MIN_STRING_GUESS_CONFIDENCE
    ? { position: best.position, confidence }
    : { position: fallback, confidence: 0 }
}
