<script setup lang="ts">
import { computed, inject } from 'vue'
import { useNodeId, useVueFlow } from '@vue-flow/core'
import {
  findStrudelFlowArrangeCell,
  orderStrudelFlowArrangeParts,
  resizeStrudelFlowArrange,
  toggleStrudelFlowArrangeCycle
} from '../../arrangeGrid'
import { STRUDEL_FLOW_MAX_ARRANGE_CYCLES } from '../../config'
import { getStrudelFlowNodeDefinition } from '../../nodeDefinitions'
import type { StrudelFlowArrangeData, StrudelFlowNode } from '../../types'
import { STRUDEL_FLOW_PART_GROUPS } from '../partGroupsKey'
import StrudelFlowStepper from './StrudelFlowStepper.vue'

const CYCLES_PER_RULER_MARK = 4

const props = defineProps<{
  data: StrudelFlowArrangeData
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowArrangeData]
}>()

const nodeId = useNodeId()
const partGroups = inject(STRUDEL_FLOW_PART_GROUPS, null)
const { getEdges, getNodes } = useVueFlow()

// A part is named for the instrument that starts its chain, not the effect that ends it.
const instrumentOf = (node: StrudelFlowNode, visited: string[] = []): StrudelFlowNode => {
  const sourceId = getEdges.value.find(
    (edge) => edge.target === node.id && !visited.includes(edge.source)
  )?.source
  const source = getNodes.value.find((candidate) => candidate.id === sourceId)
  return source === undefined
    ? node
    : instrumentOf(source as StrudelFlowNode, [...visited, node.id])
}

// A folded part is drawn as a card, so the lanes come from the parts the canvas found rather than
// from the nodes it draws; without them each node cabled in is a lane, named for its instrument.
const parts = computed(() => {
  const lanesOfParts = (partGroups?.value ?? [])
    .filter((group) => group.arrangeId === nodeId)
    .flatMap((group) => group.laneNames)
  if (lanesOfParts.length > 0) {
    return lanesOfParts.map((label) => ({ label }))
  }
  const sourceIds = new Set(
    getEdges.value.filter((edge) => edge.target === nodeId).map((edge) => edge.source)
  )
  return orderStrudelFlowArrangeParts(
    getNodes.value.filter((node): node is StrudelFlowNode => sourceIds.has(node.id))
  ).map((node, index) => ({
    label: `${index + 1}. ${getStrudelFlowNodeDefinition(instrumentOf(node).data).title}`
  }))
})

const onCycleToggle = (part: number, cycle: number): void => {
  emit('update', {
    ...props.data,
    sequence: toggleStrudelFlowArrangeCycle(props.data.sequence, part, cycle)
  })
}

const onLengthChange = (length: number): void => {
  emit('update', { ...props.data, sequence: resizeStrudelFlowArrange(props.data.sequence, length) })
}
</script>

<template>
  <div class="strudel-flow-arrange">
    <StrudelFlowStepper
      label="Cycles"
      :model-value="data.sequence.length"
      :min="1"
      :max="Math.max(STRUDEL_FLOW_MAX_ARRANGE_CYCLES, data.sequence.length)"
      @update:model-value="onLengthChange"
    />
    <p v-if="parts.length === 0" class="strudel-flow-arrange__empty">
      Cable the nodes that make each part into this one.
    </p>
    <div
      v-else
      class="strudel-flow-arrange__grid nodrag nowheel"
      role="group"
      aria-label="Arrangement"
      :style="{ '--arrange-cycles': data.sequence.length }"
    >
      <div class="strudel-flow-arrange__row" aria-hidden="true">
        <span class="strudel-flow-arrange__label" />
        <span
          v-for="(_, cycleIndex) in data.sequence"
          :key="cycleIndex"
          class="strudel-flow-arrange__mark"
        >
          {{ cycleIndex % CYCLES_PER_RULER_MARK === 0 ? cycleIndex + 1 : '' }}
        </span>
      </div>
      <div v-for="(part, partIndex) in parts" :key="partIndex" class="strudel-flow-arrange__row">
        <span class="strudel-flow-arrange__label">{{ part.label }}</span>
        <button
          v-for="(playing, cycleIndex) in data.sequence"
          :key="cycleIndex"
          type="button"
          class="strudel-flow-pad__cell strudel-flow-arrange__cell"
          :class="{
            'strudel-flow-pad__cell--on':
              findStrudelFlowArrangeCell(playing, partIndex) !== undefined
          }"
          :aria-pressed="findStrudelFlowArrangeCell(playing, partIndex) !== undefined"
          :title="findStrudelFlowArrangeCell(playing, partIndex)?.calls || undefined"
          :aria-label="`${part.label} cycle ${cycleIndex + 1}`"
          @click="onCycleToggle(partIndex, cycleIndex)"
        />
      </div>
    </div>
  </div>
</template>
