<script setup lang="ts">
import { computed, inject, markRaw } from 'vue'
import type { Component } from 'vue'
import StrudelFlowBeatsControls from './controls/StrudelFlowBeatsControls.vue'
import StrudelFlowCallList from './controls/StrudelFlowCallList.vue'
import StrudelFlowChordsControls from './controls/StrudelFlowChordsControls.vue'
import StrudelFlowArrangeControls from './controls/StrudelFlowArrangeControls.vue'
import StrudelFlowCodeControls from './controls/StrudelFlowCodeControls.vue'
import StrudelFlowMachineControls from './controls/StrudelFlowMachineControls.vue'
import StrudelFlowFunctionControls from './controls/StrudelFlowFunctionControls.vue'
import StrudelFlowMaskControls from './controls/StrudelFlowMaskControls.vue'
import StrudelFlowSlowControls from './controls/StrudelFlowSlowControls.vue'
import StrudelFlowStructControls from './controls/StrudelFlowStructControls.vue'
import StrudelFlowVoicingControls from './controls/StrudelFlowVoicingControls.vue'
import StrudelFlowPadControls from './controls/StrudelFlowPadControls.vue'
import StrudelFlowPatternControls from './controls/StrudelFlowPatternControls.vue'
import StrudelFlowSamplesControls from './controls/StrudelFlowSamplesControls.vue'
import StrudelFlowVisualizerControls from './controls/StrudelFlowVisualizerControls.vue'
import StrudelFlowVisualPreview from './controls/StrudelFlowVisualPreview.vue'
import StrudelFlowVoiceControls from './controls/StrudelFlowVoiceControls.vue'
import { STRUDEL_FLOW_VISUALIZER_WIDGET_IDS } from './visualizerWidgetIdsKey'
import type { StrudelFlowNodeData, StrudelFlowNodeKind, StrudelFlowSampleGroup } from '../types'

const props = defineProps<{
  id: string
  data: StrudelFlowNodeData
  sampleGroups?: StrudelFlowSampleGroup[]
  voiceGroups?: StrudelFlowSampleGroup[]
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowNodeData]
}>()

// An Effect node is only its call, shown by the call list instead.
const NODE_CONTROLS: Record<Exclude<StrudelFlowNodeKind, 'effect'>, Component> = {
  pad: markRaw(StrudelFlowPadControls),
  beats: markRaw(StrudelFlowBeatsControls),
  chords: markRaw(StrudelFlowChordsControls),
  notes: markRaw(StrudelFlowPatternControls),
  samples: markRaw(StrudelFlowSamplesControls),
  code: markRaw(StrudelFlowCodeControls),
  arrange: markRaw(StrudelFlowArrangeControls),
  voice: markRaw(StrudelFlowVoiceControls),
  machine: markRaw(StrudelFlowMachineControls),
  mask: markRaw(StrudelFlowMaskControls),
  struct: markRaw(StrudelFlowStructControls),
  slow: markRaw(StrudelFlowSlowControls),
  voicing: markRaw(StrudelFlowVoicingControls),
  visualizer: markRaw(StrudelFlowVisualizerControls),
  function: markRaw(StrudelFlowFunctionControls)
}

const SAMPLE_PICKING_KINDS = new Set<StrudelFlowNodeKind>(['samples', 'beats'])

// Only the nodes that pick sounds take a list; on any other it would land as an attribute.
const controlProperties = computed(() => {
  if (SAMPLE_PICKING_KINDS.has(props.data.kind)) {
    return { sampleGroups: props.sampleGroups ?? [] }
  }
  return props.data.kind === 'voice' ? { voiceGroups: props.voiceGroups ?? [] } : {}
})
const visualizerWidgetIds = inject(STRUDEL_FLOW_VISUALIZER_WIDGET_IDS, null)
const visualWidgetId = computed(() => visualizerWidgetIds?.value[props.id] ?? null)
</script>

<template>
  <StrudelFlowVisualPreview
    v-if="data.kind === 'visualizer' && data.placement === 'inline'"
    :placement="data.placement"
    :widget-id="visualWidgetId"
  />
  <StrudelFlowCallList
    v-if="data.kind === 'effect'"
    :data="data"
    @update="emit('update', $event)"
  />
  <component
    :is="NODE_CONTROLS[data.kind]"
    v-else
    :data="data"
    v-bind="controlProperties"
    @update="emit('update', $event)"
  />
</template>
