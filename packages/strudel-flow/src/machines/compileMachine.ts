import { formatStrudelFlowNumber } from '../formatNumber'
import { readMachineExtras } from './extraKnobs'
import { readMachineRowSteps } from './machineSteps'
import type {
  MachineControl,
  MachineDefinition,
  MachineSequencer,
  MachineSequencerRow,
  MachineValues
} from './types'

const writeControlCall = (control: MachineControl, values: MachineValues): string => {
  const requested = values[control.id] ?? control.defaultValue
  const inRange = Math.min(control.max, Math.max(control.min, requested))
  if (control.skipWhenDefault === true && inRange === control.defaultValue) {
    return ''
  }
  const option = control.options?.[Math.round(inRange)]
  return option === undefined
    ? `.${control.functionName}(${formatStrudelFlowNumber(inRange)})`
    : `.${control.functionName}(${JSON.stringify(option)})`
}

const writeSwitchCalls = (definition: MachineDefinition, values: MachineValues): string =>
  (definition.switches ?? [])
    .filter((machineSwitch) => values[machineSwitch.id] === 1)
    .map(
      (machineSwitch) =>
        `.${machineSwitch.functionName}(${formatStrudelFlowNumber(machineSwitch.onValue)})`
    )
    .join('')

const SILENT_STEP = '~'

const writeRowPattern = (
  row: MachineSequencerRow,
  stepCount: number,
  values: MachineValues
): string => {
  const steps = readMachineRowSteps(row, stepCount, values)
    .map((state) => (state === 0 ? SILENT_STEP : (row.tokens[state - 1] ?? SILENT_STEP)))
    .join(' ')
  const sound = row.sound === undefined ? '' : `.s(${JSON.stringify(row.sound)})`
  return `${row.functionName}("${steps}")${sound}`
}

const writeSequencerPattern = (sequencer: MachineSequencer, values: MachineValues): string => {
  const rowPatterns = sequencer.rows.map((row) => writeRowPattern(row, sequencer.stepCount, values))
  return rowPatterns.length === 1 ? (rowPatterns[0] ?? '') : `stack(${rowPatterns.join(', ')})`
}

const findControl = (definition: MachineDefinition, id: string): MachineControl | undefined =>
  definition.sections.flatMap((section) => section.controls).find((control) => control.id === id)

const readControlNumber = (
  definition: MachineDefinition,
  id: string,
  values: MachineValues
): number => values[id] ?? findControl(definition, id)?.defaultValue ?? 0

const readControlOption = (
  definition: MachineDefinition,
  id: string,
  values: MachineValues
): string =>
  findControl(definition, id)?.options?.[Math.round(readControlNumber(definition, id, values))] ??
  ''

const writeSweepCall = (definition: MachineDefinition, values: MachineValues): string => {
  const target = readControlOption(definition, 'target', values)
  const shape = readControlOption(definition, 'shape', values)
  const [low, high, bars] = ['low', 'high', 'bars'].map((id) =>
    formatStrudelFlowNumber(readControlNumber(definition, id, values))
  )
  return `.${target}(${shape}.range(${low}, ${high}).slow(${bars}))`
}

const chainControlCalls = (
  definition: MachineDefinition,
  values: MachineValues,
  pattern: string
): string =>
  `${definition.sections
    .flatMap((section) => section.controls)
    .reduce(
      (chained, control) => `${chained}${writeControlCall(control, values)}`,
      pattern
    )}${writeSwitchCalls(definition, values)}`

const writeExtraCalls = (values: MachineValues): string =>
  readMachineExtras(values)
    .map(({ name, value }) => `.${name}(${formatStrudelFlowNumber(value)})`)
    .join('')

/**
 * Writes the machine's code. An effect chains one call per control onto the incoming pattern, in
 * faceplate order. A machine with a sequencer plays its own steps and chains its controls onto them.
 * @param definition - the machine
 * @param values - knob and step values by id; a missing one uses its default
 * @param input - the pattern cabled in, which a sequencer machine ignores
 * @returns the pattern, or nothing while an effect has nothing cabled in
 */
export const compileMachinePattern = (
  definition: MachineDefinition,
  values: MachineValues,
  input: string
): string => {
  const code = compileOwnPattern(definition, values, input)
  return code.length === 0 ? code : `${code}${writeExtraCalls(values)}`
}

const compileOwnPattern = (
  definition: MachineDefinition,
  values: MachineValues,
  input: string
): string => {
  if (definition.sequencer !== undefined) {
    return chainControlCalls(
      definition,
      values,
      writeSequencerPattern(definition.sequencer, values)
    )
  }
  if (input.length === 0) {
    return ''
  }
  return definition.sweep === true
    ? `${input}${writeSweepCall(definition, values)}`
    : chainControlCalls(definition, values, input)
}
