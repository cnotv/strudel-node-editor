<script setup lang="ts">
import { findBuiltInMachine } from '../../machines/findMachine'
import { applyDelayValue, readDelayValues } from '../../machines/machineNodeValues'
import StrudelFlowMachineFaceplate from './StrudelFlowMachineFaceplate.vue'
import type { StrudelFlowDelayData } from '../../types'

const props = defineProps<{
  data: StrudelFlowDelayData
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowDelayData]
}>()

const machine = findBuiltInMachine('delay')

const onChange = (controlId: string, value: number): void => {
  emit('update', applyDelayValue(props.data, controlId, value))
}
</script>

<template>
  <StrudelFlowMachineFaceplate
    :definition="machine"
    :values="readDelayValues(data)"
    @change="onChange"
  />
</template>
