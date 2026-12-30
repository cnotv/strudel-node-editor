import { isStrudelFlowNodeKind, readStrudelFlowNodeData } from './readStrudelFlowNodeData'
import type {
  StrudelFlowMuteFlag,
  StrudelFlowNodeData,
  StrudelFlowNodeLabel,
  StrudelFlowNodePreset,
  StrudelFlowNodePresets
} from './types'

const MAX_NAME_LENGTH = 40

/**
 * The group of presets a node can use: a machine's presets fit only that machine, and a function's
 * only that function, while every other kind has one group.
 * @param data - the node's data
 * @returns the key presets for this node are filed under
 */
export const readPresetGroup = (data: StrudelFlowNodeData): string => {
  if (data.kind === 'machine') {
    return `machine:${data.machineId}`
  }
  return data.kind === 'function' ? `function:${data.name}` : data.kind
}

// A preset is how a node is set, not which node it is: its name and mute stay with the node.
const withoutNodeIdentity = (data: StrudelFlowNodeData): StrudelFlowNodeData => {
  const { label: _label, ...unlabelled } = data
  return 'muted' in unlabelled ? { ...unlabelled, muted: undefined } : unlabelled
}

/**
 * The presets with one saved from a node. A preset of the same name in the same group is replaced.
 * @param presets - the presets saved so far
 * @param data - the node's current settings
 * @param name - what to call the preset
 * @returns new presets, unchanged when the name is blank
 */
export const savePreset = (
  presets: StrudelFlowNodePresets,
  data: StrudelFlowNodeData,
  name: string
): StrudelFlowNodePresets => {
  const trimmed = name.trim().slice(0, MAX_NAME_LENGTH)
  if (trimmed === '') {
    return presets
  }
  const group = readPresetGroup(data)
  const others = (presets[group] ?? []).filter((preset) => preset.name !== trimmed)
  return { ...presets, [group]: [...others, { name: trimmed, data: withoutNodeIdentity(data) }] }
}

/**
 * The presets without one of a node's group.
 * @param presets - the presets saved so far
 * @param data - a node the preset fits
 * @param name - the preset to delete
 * @returns new presets
 */
export const removePreset = (
  presets: StrudelFlowNodePresets,
  data: StrudelFlowNodeData,
  name: string
): StrudelFlowNodePresets => {
  const group = readPresetGroup(data)
  return { ...presets, [group]: (presets[group] ?? []).filter((preset) => preset.name !== name) }
}

const readNodeIdentity = (
  current: StrudelFlowNodeData
): StrudelFlowNodeLabel & StrudelFlowMuteFlag => ({
  ...(current.label === undefined ? {} : { label: current.label }),
  ...('muted' in current && current.muted === true ? { muted: true } : {})
})

/**
 * A node's data with a preset's settings, keeping the node's own name and mute.
 * @param current - the node's data now
 * @param preset - the preset to apply
 * @returns the data to store on the node
 */
export const applyPreset = (
  current: StrudelFlowNodeData,
  preset: StrudelFlowNodePreset
): StrudelFlowNodeData => ({ ...preset.data, ...readNodeIdentity(current) })

const readKind = (data: unknown): unknown =>
  typeof data === 'object' && data !== null && 'kind' in data ? data.kind : null

const readPreset = (value: unknown): StrudelFlowNodePreset | null => {
  if (typeof value !== 'object' || value === null || !('name' in value) || !('data' in value)) {
    return null
  }
  const { name, data } = value
  const kind = readKind(data)
  return typeof name === 'string' && name !== '' && isStrudelFlowNodeKind(kind)
    ? { name, data: readStrudelFlowNodeData(kind, data) }
    : null
}

/**
 * Reads the stored presets, dropping anything that is not a named preset of a known node kind, so
 * damaged storage never breaks a node's menu.
 * @param rawValue - the stored text, or null when nothing was stored
 * @returns the presets that can be applied
 */
export const parseNodePresets = (rawValue: string | null): StrudelFlowNodePresets => {
  try {
    const parsed: unknown = JSON.parse(rawValue ?? '{}')
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? Object.fromEntries(
          Object.entries(parsed).map(([group, list]) => [
            group,
            Array.isArray(list) ? list.flatMap((item) => readPreset(item) ?? []) : []
          ])
        )
      : {}
  } catch {
    return {}
  }
}
