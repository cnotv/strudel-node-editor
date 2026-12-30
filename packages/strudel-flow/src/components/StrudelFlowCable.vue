<script setup lang="ts">
import { computed, inject } from 'vue'
import { BaseEdge, EdgeLabelRenderer, getBezierPath, useVueFlow } from '@vue-flow/core'
import type { EdgeProps } from '@vue-flow/core'
import { Plus, Unplug } from 'lucide-vue-next'
import { STRUDEL_FLOW_GRAPH_PROBLEMS } from './graphProblemsKey'
import { STRUDEL_FLOW_INSERT_INTO_CABLE } from './insertIntoCableKey'

const props = defineProps<EdgeProps>()

const { removeEdges } = useVueFlow()
const insertIntoCable = inject(STRUDEL_FLOW_INSERT_INTO_CABLE, null)

const graphProblems = inject(STRUDEL_FLOW_GRAPH_PROBLEMS, null)
const problem = computed(() => graphProblems?.value.cables[props.id] ?? null)

const path = computed(() =>
  getBezierPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition
  })
)
</script>

<template>
  <BaseEdge
    :id="id"
    :path="path[0]"
    :marker-end="markerEnd"
    :style="style"
    :interaction-width="24"
  />
  <EdgeLabelRenderer>
    <p
      v-if="problem !== null"
      class="strudel-flow-edge__problem nodrag nopan"
      role="alert"
      :style="{ transform: `translate(-50%, -150%) translate(${path[1]}px, ${path[2]}px)` }"
    >
      {{ problem }}
    </p>
    <button
      v-if="insertIntoCable !== null"
      type="button"
      class="strudel-flow-edge__insert nodrag nopan"
      :class="{ 'strudel-flow-edge__insert--selected': selected }"
      :style="{ transform: `translate(-50%, -50%) translate(${path[1]}px, ${path[2]}px)` }"
      aria-label="Insert a node"
      title="Insert a node"
      @click.stop="insertIntoCable(id)"
    >
      <Plus aria-hidden="true" />
    </button>
    <button
      type="button"
      class="strudel-flow-edge__remove nodrag nopan"
      :class="{ 'strudel-flow-edge__remove--selected': selected }"
      :style="{ transform: `translate(-50%, -50%) translate(${path[1]}px, ${path[2]}px)` }"
      aria-label="Disconnect"
      title="Disconnect"
      @click.stop="removeEdges([id])"
    >
      <Unplug aria-hidden="true" />
    </button>
  </EdgeLabelRenderer>
</template>
