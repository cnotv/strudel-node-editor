/**
 * Rounds a control value to the two decimals a Strudel call reads cleanly as.
 * @param value - the control value
 * @returns the rounded number, or zero when the value is not finite
 */
export const formatStrudelFlowNumber = (value: number): number =>
  Number.isFinite(value) ? Math.round(value * 100) / 100 : 0
