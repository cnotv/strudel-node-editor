import { formatStrudelFlowNumber } from '../formatNumber'
import type { MachineControl, MachineDefinition, MachineValues } from './types'

const writeControlCall = (control: MachineControl, values: MachineValues): string => {
  const requested = values[control.id] ?? control.defaultValue
  const inRange = Math.min(control.max, Math.max(control.min, requested))
  return `.${control.functionName}(${formatStrudelFlowNumber(inRange)})`
}

/**
 * Chains one call per control onto the incoming pattern, in faceplate order.
 * @param definition - the machine
 * @param values - knob values by control id; a missing one uses the control's default
 * @param input - the pattern cabled in
 * @returns the extended pattern, or nothing while nothing is cabled in
 */
export const compileMachinePattern = (
  definition: MachineDefinition,
  values: MachineValues,
  input: string
): string =>
  input.length === 0
    ? ''
    : definition.sections
        .flatMap((section) => section.controls)
        .reduce((pattern, control) => `${pattern}${writeControlCall(control, values)}`, input)
