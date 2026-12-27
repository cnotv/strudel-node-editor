import type { MachineCurveReference, MachineSnapReference } from './types'

const clampUnit = (position: number): number => Math.min(1, Math.max(0, position))

/**
 * The value a knob at this position writes. A log curve spaces a cutoff the way the ear hears it,
 * so half way is the geometric mean rather than the middle of the Hz range.
 * @param reference - the control's range and curve
 * @param position - the knob angle from 0 (fully left) to 1 (fully right)
 * @returns the value inside the control's range
 */
export const machinePositionToValue = (
  reference: MachineCurveReference,
  position: number
): number => {
  const { min, max, curve } = reference
  const unit = clampUnit(position)
  return curve === 'log' ? min * (max / min) ** unit : min + (max - min) * unit
}

/**
 * The knob position that writes this value, the inverse of machinePositionToValue.
 * @param reference - the control's range and curve
 * @param value - a value, clamped into the range first
 * @returns the knob angle from 0 to 1
 */
export const machineValueToPosition = (reference: MachineCurveReference, value: number): number => {
  const { min, max, curve } = reference
  const clamped = Math.min(max, Math.max(min, value))
  return curve === 'log'
    ? Math.log(clamped / min) / Math.log(max / min)
    : (clamped - min) / (max - min)
}

/**
 * A value moved onto the control's step grid and into its range, so a drag writes 433 rather than
 * 433.456 and never leaves the range through rounding.
 * @param reference - the control's range and step
 * @param value - the value to snap
 * @returns the nearest step inside the range
 */
export const snapMachineValue = (reference: MachineSnapReference, value: number): number => {
  const { min, max, step } = reference
  const onGrid = Math.round(value / step) * step
  const clamped = Math.min(max, Math.max(min, onGrid))
  return Number(clamped.toFixed(6))
}
