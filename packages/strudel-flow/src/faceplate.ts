import type { StrudelFlowNodeData } from './types'

/**
 * Whether a node is drawn as one hardware panel, so it adds no card or title of its own.
 * @param data - the node's settings
 * @returns true for a machine or a drum kit
 */
export const isStrudelFlowFaceplate = (data: StrudelFlowNodeData): boolean =>
  data.kind === 'machine' || (data.kind === 'beats' && data.bank !== undefined)
