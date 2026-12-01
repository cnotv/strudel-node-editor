import { buildStringModel, formatFretPosition } from '@webgamekit/bass-midi'
import type { StringMeasurement, StringModel } from '@webgamekit/bass-midi'
import { readStorage } from '../utils/storage'
import {
  BASS_DEFAULT_CALIBRATION,
  BASS_MUTED_CALIBRATION_STORAGE_KEY,
  BASS_STRING_CALIBRATION_STORAGE_KEY,
  BASS_STRING_GUESS_DEFAULT_MS,
  BASS_STRING_GUESS_MAX_MS,
  BASS_STRING_GUESS_MIN_MS,
  BASS_STRING_GUESS_MS_STORAGE_KEY
} from './config'

/**
 *
 * @param value
 */
/**
 * Whether a stored value has the shape of a calibration measurement.
 * @param value - Anything read from storage or a file
 * @returns True for a measurement with a string, fret and inharmonicity
 */
export const isStringMeasurement = (value: unknown): value is StringMeasurement =>
  typeof value === 'object' &&
  value !== null &&
  ['stringIndex', 'fret', 'inharmonicity'].every(
    (key) => typeof Reflect.get(value, key) === 'number'
  )

/**
 *
 * @param text
 */
/**
 * Reads JSON without throwing, since stored text may be damaged.
 * @param text - The JSON text
 * @returns The parsed value, or null when the text is not JSON
 */
export const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 *
 * @param value
 */
/**
 * Keeps the valid measurements of a stored list.
 * @param value - The parsed list
 * @returns Only the entries shaped like measurements
 */
export const measurementsFrom = (value: unknown): StringMeasurement[] =>
  Array.isArray(value) ? value.filter(isStringMeasurement) : []

/**
 *
 * @param value
 */
/**
 * Accepts a string guess delay only inside the range the detector supports.
 * @param value - The stored delay
 * @returns The delay, or null when missing or out of range
 */
export const validStringGuessMs = (value: unknown): number | null =>
  typeof value === 'number' &&
  value >= BASS_STRING_GUESS_MIN_MS &&
  value <= BASS_STRING_GUESS_MAX_MS
    ? value
    : null

/**
 *
 */
/**
 * The calibration measurements the Bass tab saved.
 * @returns The saved measurements, or the default calibration until one is saved
 */
export const readStringCalibration = (): StringMeasurement[] => {
  const stored = readStorage(BASS_STRING_CALIBRATION_STORAGE_KEY)
  return stored === null ? BASS_DEFAULT_CALIBRATION : measurementsFrom(parseJson(stored))
}

/**
 *
 */
/**
 * The calibration notes the player muted in the Bass tab.
 * @returns The muted notes, written as string letter and fret
 */
export const readMutedCalibration = (): string[] => {
  const stored = parseJson(readStorage(BASS_MUTED_CALIBRATION_STORAGE_KEY) ?? '[]')
  return Array.isArray(stored) ? stored.filter((name) => typeof name === 'string') : []
}

/**
 * The string calibration the Bass tab saved, as a game needs it to tell which string and fret a
 * note was played on.
 * @returns The string model, null until every open string was calibrated, and the delay in
 * milliseconds after a pluck at which the string is guessed.
 */
export const readBassStringSetup = (): { model: StringModel | null; stringGuessMs: number } => {
  const mutedSteps = readMutedCalibration()
  const measurements: StringMeasurement[] = readStringCalibration().filter(
    (measurement) => !mutedSteps.includes(formatFretPosition(measurement))
  )
  return {
    model: buildStringModel(measurements),
    stringGuessMs:
      validStringGuessMs(Number(readStorage(BASS_STRING_GUESS_MS_STORAGE_KEY))) ??
      BASS_STRING_GUESS_DEFAULT_MS
  }
}
