<script setup lang="ts">
import { findBuiltInMachine } from '../../machines/findMachine'
import StrudelFlowMachineFaceplate from './StrudelFlowMachineFaceplate.vue'
import type { StrudelFlowMachineData } from '../../types'

const props = defineProps<{
  data: StrudelFlowMachineData
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowMachineData]
}>()

const onChange = (controlId: string, value: number): void => {
  emit('update', { ...props.data, values: { ...props.data.values, [controlId]: value } })
}
</script>

<template>
  <StrudelFlowMachineFaceplate
    :definition="findBuiltInMachine(data.machineId)"
    :values="data.values"
    @change="onChange"
  />
</template>
