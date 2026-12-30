import type { StrudelFlowNodeData } from './types'

/**
 * The name a node shows: the one the user gave it, or the kind's own title.
 * @param data - the node's data
 * @param defaultTitle - what the node is called until it is renamed
 * @returns the title to draw
 */
export const readStrudelFlowNodeTitle = (data: StrudelFlowNodeData, defaultTitle: string): string =>
  data.label ?? defaultTitle

/**
 * The label a typed name stands for, or none when it is blank or the kind's own title.
 * @param text - what the user typed
 * @param defaultTitle - the kind's own title, which needs no label to be shown
 * @returns the trimmed name to keep, or undefined
 */
export const readStrudelFlowLabelText = (
  text: string,
  defaultTitle: string
): string | undefined => {
  const name = text.trim()
  return name === '' || name === defaultTitle ? undefined : name
}

/**
 * The node's data with a new name, or without one when the text is blank or the kind's own title.
 * @param data - the node's data
 * @param text - what the user typed
 * @param defaultTitle - the kind's own title, which needs no label to be shown
 * @returns data carrying the trimmed name, or none
 */
export const renameStrudelFlowNode = (
  data: StrudelFlowNodeData,
  text: string,
  defaultTitle: string
): StrudelFlowNodeData => {
  const label = readStrudelFlowLabelText(text, defaultTitle)
  return { ...data, label }
}
