<script setup lang="ts">
import { computed } from 'vue'
import { findMachineOrNull } from '../../machines/findMachine'
import StrudelFlowMachineFaceplate from './StrudelFlowMachineFaceplate.vue'
import { readStrudelFlowLabelText } from '../../nodeLabel'
import type { StrudelFlowMachineData, StrudelFlowNodeLabel } from '../../types'

const props = defineProps<{
  data: StrudelFlowMachineData & StrudelFlowNodeLabel
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowMachineData & StrudelFlowNodeLabel]
}>()

const definition = computed(() => findMachineOrNull(props.data.machineId))

const onRename = (text: string): void => {
  emit('update', {
    ...props.data,
    label: readStrudelFlowLabelText(text, definition.value?.name ?? '')
  })
}

const onChange = (controlId: string, value: number): void => {
  emit('update', { ...props.data, values: { ...props.data.values, [controlId]: value } })
}

const onRemove = (controlId: string): void => {
  emit('update', {
    ...props.data,
    values: Object.fromEntries(
      Object.entries(props.data.values).filter(([key]) => key !== controlId)
    )
  })
}
</script>

<template>
  <p v-if="definition === null" class="strudel-flow-machine__missing" role="status">
    This machine was deleted from your sets. The node passes the sound through unchanged.
  </p>
  <StrudelFlowMachineFaceplate
    v-else
    :definition="definition"
    :values="data.values"
    :name="data.label ?? definition.name"
    @change="onChange"
    @remove="onRemove"
    @rename="onRename"
  />
</template>
