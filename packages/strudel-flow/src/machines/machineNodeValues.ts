import type { StrudelFlowDelayData, StrudelFlowFilterData } from '../types'
import type { MachineValues } from './types'

/**
 * The Filter node's data as machine knob values.
 * @param data - the node data
 * @returns the values by control id
 */
export const readFilterValues = (data: StrudelFlowFilterData): MachineValues => ({
  cutoff: data.cutoff,
  resonance: data.resonance
})

/**
 * The Filter node's data with one machine knob applied.
 * @param data - the node data
 * @param controlId - the control that moved
 * @param value - the control's new value
 * @returns new data, or the same data for a control the node does not have
 */
export const applyFilterValue = (
  data: StrudelFlowFilterData,
  controlId: string,
  value: number
): StrudelFlowFilterData => {
  if (controlId === 'cutoff') {
    return { ...data, cutoff: value }
  }
  return controlId === 'resonance' ? { ...data, resonance: value } : data
}

/**
 * The Delay node's data as machine knob values.
 * @param data - the node data
 * @returns the values by control id
 */
export const readDelayValues = (data: StrudelFlowDelayData): MachineValues => ({
  mix: data.mix,
  time: data.time,
  feedback: data.feedback
})

/**
 * The Delay node's data with one machine knob applied.
 * @param data - the node data
 * @param controlId - the control that moved
 * @param value - the control's new value
 * @returns new data, or the same data for a control the node does not have
 */
export const applyDelayValue = (
  data: StrudelFlowDelayData,
  controlId: string,
  value: number
): StrudelFlowDelayData => {
  if (controlId === 'mix') {
    return { ...data, mix: value }
  }
  if (controlId === 'time') {
    return { ...data, time: value }
  }
  return controlId === 'feedback' ? { ...data, feedback: value } : data
}
