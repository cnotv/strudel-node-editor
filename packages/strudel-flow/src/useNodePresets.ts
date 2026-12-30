import { computed, ref, type ComputedRef } from 'vue'
import { STRUDEL_FLOW_PRESETS_STORAGE_KEY } from './config'
import { parseNodePresets, readPresetGroup, removePreset, savePreset } from './nodePresets'
import { readStorage, writeStorage } from './storage'
import type { StrudelFlowNodeData, StrudelFlowNodePreset, StrudelFlowNodePresets } from './types'

// Presets belong to the person, not to a node, so every node's menu reads the same store.
const presets = ref<StrudelFlowNodePresets>(
  parseNodePresets(readStorage(STRUDEL_FLOW_PRESETS_STORAGE_KEY))
)

const store = (next: StrudelFlowNodePresets): void => {
  presets.value = next
  writeStorage(STRUDEL_FLOW_PRESETS_STORAGE_KEY, JSON.stringify(next))
}

/**
 * The saved presets, and the controls to add one from a node or delete one.
 * @param readData - the data of the node whose menu is asking
 * @returns the presets that fit that node, and the save and delete actions
 */
export const useNodePresets = (
  readData: () => StrudelFlowNodeData
): {
  fitting: ComputedRef<StrudelFlowNodePreset[]>
  save: (name: string) => void
  remove: (name: string) => void
} => ({
  fitting: computed(() => presets.value[readPresetGroup(readData())] ?? []),
  save: (name) => store(savePreset(presets.value, readData(), name)),
  remove: (name) => store(removePreset(presets.value, readData(), name))
})
