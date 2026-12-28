import { STRUDEL_FLOW_DRUM_EXTRA_KNOBS, STRUDEL_FLOW_DRUM_LEVEL_WAVES } from './config'
import { readStrudelFlowDrumSteps } from './drumPattern'

/** A drum's level as steps can show it. */
export type DrumLevel =
  | { kind: 'number'; value: number }
  | { kind: 'steps'; bars: (number | null)[][] }
  | { kind: 'signal'; wave: string; low: number; high: number }
  | { kind: 'text' }

export type DrumExtra = { name: string; value: number }

const NUMBER_PATTERN = /^-?(\d+\.?\d*|\.\d+)$/
const SIGNAL_PATTERN = new RegExp(
  `^(${STRUDEL_FLOW_DRUM_LEVEL_WAVES.join('|')})\\.range\\((-?(?:\\d+\\.?\\d*|\\.\\d+)),\\s*(-?(?:\\d+\\.?\\d*|\\.\\d+))\\)$`
)
const QUOTED_PATTERN = /^"([^"]*)"$/
const EXTRA_CALL_PATTERN = /^\.(\w+)\((-?(?:\d+\.?\d*|\.\d+))\)/

const readLevelBars = (pattern: string): (number | null)[][] | null => {
  const bars = readStrudelFlowDrumSteps(pattern)
  const isNumeric = bars?.every((bar) =>
    bar.every((word) => word === null || NUMBER_PATTERN.test(word))
  )
  return bars === null || isNumeric !== true
    ? null
    : bars.map((bar) => bar.map((word) => (word === null ? null : Number(word))))
}

/**
 * Reads what a drum's `.gain(...)` is given.
 * @param level - the argument as written, such as `.95` or `"[.12 .08]*4"`
 * @returns a number for a knob, a signal swept between two knobs, steps for a level on each step,
 * or text for anything else
 */
export const readStrudelFlowDrumLevel = (level: string): DrumLevel => {
  const text = level.trim()
  if (NUMBER_PATTERN.test(text)) {
    return { kind: 'number', value: Number(text) }
  }
  const signal = SIGNAL_PATTERN.exec(text)
  if (signal !== null) {
    return {
      kind: 'signal',
      wave: signal[1] ?? '',
      low: Number(signal[2]),
      high: Number(signal[3])
    }
  }
  const quoted = QUOTED_PATTERN.exec(text)?.[1]
  const bars = quoted === undefined ? null : readLevelBars(quoted)
  return bars === null ? { kind: 'text' } : { kind: 'steps', bars }
}

/**
 * Writes a knob value as the song writes it, without a leading zero.
 * @param value - the number
 * @returns text such as `.95`
 */
export const writeStrudelFlowDrumNumber = (value: number): string =>
  String(Math.round(value * 1000) / 1000).replace(/^(-?)0\./, '$1.')

const readExtraCalls = (extras: string): DrumExtra[] | null => {
  if (extras.length === 0) {
    return []
  }
  const match = EXTRA_CALL_PATTERN.exec(extras)
  const name = match?.[1]
  const rest = match === null ? null : readExtraCalls(extras.slice(match[0].length))
  return name === undefined ||
    match === null ||
    rest === null ||
    !(name in STRUDEL_FLOW_DRUM_EXTRA_KNOBS)
    ? null
    : [{ name, value: Number(match[2]) }, ...rest]
}

/**
 * Reads a drum's extra calls as knobs.
 * @param extras - the calls as written, such as `.delay(.3).delaytime(.352)`
 * @returns one entry per call, or null when any call is not a plain number a knob covers
 */
export const readStrudelFlowDrumExtras = (extras: string): DrumExtra[] | null =>
  readExtraCalls(extras.trim())

/**
 * Writes knobs back as calls.
 * @param extras - the calls, in order
 * @returns the text to chain after the gain
 */
export const writeStrudelFlowDrumExtras = (extras: DrumExtra[]): string =>
  extras.map(({ name, value }) => `.${name}(${writeStrudelFlowDrumNumber(value)})`).join('')

/**
 * Writes a swept level as the song writes it.
 * @param wave - the signal, such as `saw`
 * @param low - where the sweep starts
 * @param high - where the sweep ends
 * @returns text such as `saw.range(.2, .55)`
 */
export const writeStrudelFlowDrumSignal = (wave: string, low: number, high: number): string =>
  `${wave}.range(${writeStrudelFlowDrumNumber(low)}, ${writeStrudelFlowDrumNumber(high)})`

/**
 * Adds a knob to a drum, on its default.
 * @param extras - the drum's knobs
 * @param name - the Strudel function the new knob writes
 * @returns the knobs with the new one last
 */
export const addStrudelFlowDrumExtra = (extras: DrumExtra[], name: string): DrumExtra[] => [
  ...extras,
  { name, value: STRUDEL_FLOW_DRUM_EXTRA_KNOBS[name]?.defaultValue ?? 0 }
]

/**
 * Removes a knob from a drum.
 * @param extras - the drum's knobs
 * @param name - the knob to take off
 * @returns the knobs left
 */
export const removeStrudelFlowDrumExtra = (extras: DrumExtra[], name: string): DrumExtra[] =>
  extras.filter((extra) => extra.name !== name)

/**
 * Lists the knobs a drum can still be given.
 * @param extras - the drum's knobs
 * @returns each knob the drum lacks, with the name it writes and the label on its panel
 */
export const listStrudelFlowDrumExtraChoices = (
  extras: DrumExtra[]
): { name: string; label: string }[] =>
  Object.entries(STRUDEL_FLOW_DRUM_EXTRA_KNOBS)
    .filter(([name]) => !extras.some((extra) => extra.name === name))
    .map(([name, knob]) => ({ name, label: knob.label }))
