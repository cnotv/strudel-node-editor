import { buildStringModel } from '@webgamekit/bass-midi'
import type { Instrument, StringMeasurement, StringModel } from '@webgamekit/bass-midi'
import { readStorage } from '../utils/storage'
import {
  BASS_STRING_GUESS_DEFAULT_MS,
  BASS_STRING_GUESS_MAX_MS,
  BASS_STRING_GUESS_MIN_MS,
  BASS_STRING_GUESS_MS_STORAGE_KEY,
  BASS_VOLUME_MAX_PERCENT,
  BASS_MONITOR_DEFAULT_PERCENT,
  BASS_MONITOR_GAIN_AT_UNITY,
  BASS_MONITOR_VOLUME_STORAGE_KEY,
  BASS_SYNTH_DEFAULT_PERCENT,
  BASS_SYNTH_VOLUME_STORAGE_KEY,
  BASS_VOLUME_UNITY_PERCENT,
  STRUDEL_TAB_INSTRUMENTS
} from './config'
import type { StrudelBassPlayback } from './types'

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
 * Keeps the valid measurements of a stored list.
 * @param value - The parsed list
 * @returns Only the entries shaped like measurements
 */
export const measurementsFrom = (value: unknown): StringMeasurement[] =>
  Array.isArray(value) ? value.filter(isStringMeasurement) : []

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
 * A playback volume the Instrument tab saved, kept only inside the sliders' range.
 * @param storageKey - Where the volume is stored
 * @param defaultPercent - The volume until one is saved, or when the saved one is damaged
 * @returns The volume in percent
 */
export const readBassVolumePercent = (storageKey: string, defaultPercent: number): number => {
  const stored = readStorage(storageKey)
  const percent = stored === null || stored.trim() === '' ? Number.NaN : Number(stored)
  return percent >= 0 && percent <= BASS_VOLUME_MAX_PERCENT ? percent : defaultPercent
}

/**
 * The calibration measurements the Instrument tab saved.
 * @param instrument - Whose calibration. Default `bass`
 * @returns The saved measurements, or the default calibration until one is saved
 */
export const readStringCalibration = (instrument: Instrument = 'bass'): StringMeasurement[] => {
  const { calibrationStorageKey, defaultCalibration } = STRUDEL_TAB_INSTRUMENTS[instrument]
  const stored = readStorage(calibrationStorageKey)
  return stored === null ? defaultCalibration : measurementsFrom(parseJson(stored))
}

/**
 * The string calibration the Instrument tab saved, as a game needs it to tell which string and fret a
 * note was played on.
 * @param instrument - Whose calibration. Default `bass`
 * @returns The string model, null until every open string was calibrated, and the delay in
 * milliseconds after a pluck at which the string is guessed.
 */
export const readBassStringSetup = (
  instrument: Instrument = 'bass'
): { model: StringModel | null; stringGuessMs: number } => {
  return {
    model: buildStringModel(readStringCalibration(instrument), instrument),
    stringGuessMs:
      validStringGuessMs(Number(readStorage(BASS_STRING_GUESS_MS_STORAGE_KEY))) ??
      BASS_STRING_GUESS_DEFAULT_MS
  }
}

/**
 * The gain Monitor plays the raw bass at, boosted since an instrument input arrives quietly.
 * @param percent - Monitor's slider, in percent
 * @returns The gain
 */
export const toBassMonitorGain = (percent: number): number =>
  (percent * BASS_MONITOR_GAIN_AT_UNITY) / BASS_VOLUME_UNITY_PERCENT

/**
 * The level Synth plays notes at.
 * @param percent - Synth's slider, in percent
 * @returns The level, 1 at 100 percent
 */
export const toBassSynthLevel = (percent: number): number => percent / BASS_VOLUME_UNITY_PERCENT

/**
 * The playback the player set in the Instrument tab, so a game can play the bass the same way.
 * @param defaults - The percents to use until the player moves a slider; the tab's own by default
 * @returns The monitor gain and synth level, both 0 when off
 */
export const readBassPlayback = ({
  monitorPercent = BASS_MONITOR_DEFAULT_PERCENT,
  synthPercent = BASS_SYNTH_DEFAULT_PERCENT
}: { monitorPercent?: number; synthPercent?: number } = {}): StrudelBassPlayback => ({
  monitorVolume: toBassMonitorGain(
    readBassVolumePercent(BASS_MONITOR_VOLUME_STORAGE_KEY, monitorPercent)
  ),
  synthVolume: toBassSynthLevel(readBassVolumePercent(BASS_SYNTH_VOLUME_STORAGE_KEY, synthPercent))
})
