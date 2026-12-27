<script setup lang="ts">
import { findBuiltInMachine } from '../../machines/findMachine'
import { applyFilterValue, readFilterValues } from '../../machines/machineNodeValues'
import StrudelFlowMachineFaceplate from './StrudelFlowMachineFaceplate.vue'
import type { StrudelFlowFilterData } from '../../types'

const props = defineProps<{
  data: StrudelFlowFilterData
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowFilterData]
}>()

const machine = findBuiltInMachine('filter')

const onChange = (controlId: string, value: number): void => {
  emit('update', applyFilterValue(props.data, controlId, value))
}
</script>

<template>
  <StrudelFlowMachineFaceplate
    :definition="machine"
    :values="readFilterValues(data)"
    @change="onChange"
  />
</template>
