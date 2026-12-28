<script setup lang="ts">
import { computed, inject, markRaw, ref } from 'vue'
import type { Component } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { Code2, Ellipsis, SquareCode, Trash2 } from 'lucide-vue-next'
import StrudelFlowMuteSolo from './StrudelFlowMuteSolo.vue'
import { isStrudelFlowDataMuted, toggleStrudelFlowMute } from '../muteSolo'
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
import { isStrudelFlowInstrument } from '../nodeDefaults'
import { getStrudelFlowNodeDefinition } from '../nodeDefinitions'
import { generateStrudelFlowNodePattern } from '../nodePatterns'
import { STRUDEL_FLOW_PART_GROUPS } from './partGroupsKey'
import { STRUDEL_FLOW_VISUALIZER_WIDGET_IDS } from './visualizerWidgetIdsKey'
import type { StrudelFlowNodeData, StrudelFlowNodeKind, StrudelFlowSampleGroup } from '../types'

const props = defineProps<{
  id: string
  data: StrudelFlowNodeData
  selected?: boolean
  sampleGroups?: StrudelFlowSampleGroup[]
  voiceGroups?: StrudelFlowSampleGroup[]
  /** True while this node's instruments are the only ones playing. */
  isSoloed?: boolean
  /** True while one of this node's notes sounds. */
  isPlaying?: boolean
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowNodeData]
  remove: [nodeId: string]
  showCode: [nodeId: string]
  solo: [nodeId: string]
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

const EFFECT_CODE_INPUT = 'pattern'
const SAMPLE_PICKING_KINDS = new Set<StrudelFlowNodeKind>(['samples', 'beats'])

const isMenuOpen = ref(false)
const isCodeVisible = ref(false)

const definition = computed(() => getStrudelFlowNodeDefinition(props.data))
const title = computed(() =>
  props.data.kind === 'function' ? props.data.name : definition.value.title
)
// Only the nodes that pick sounds take a list; on any other it would land as an attribute.
const controlProperties = computed(() => {
  if (SAMPLE_PICKING_KINDS.has(props.data.kind)) {
    return { sampleGroups: props.sampleGroups ?? [] }
  }
  return props.data.kind === 'voice' ? { voiceGroups: props.voiceGroups ?? [] } : {}
})
const visualizerWidgetIds = inject(STRUDEL_FLOW_VISUALIZER_WIDGET_IDS, null)
const visualWidgetId = computed(() => visualizerWidgetIds?.value[props.id] ?? null)
const isInstrument = computed(() => isStrudelFlowInstrument(props.data))
const isMuted = computed(() => isStrudelFlowDataMuted(props.data))
// A machine or a drum kit is drawn as one hardware panel, so the node adds no card around it.
const isFaceplate = computed(
  () =>
    props.data.kind === 'machine' || (props.data.kind === 'beats' && props.data.bank !== undefined)
)

// A node of a part is one section of that part's instrument, so it takes the panel's hardware look.
const partGroups = inject(STRUDEL_FLOW_PART_GROUPS, null)
const isPartSection = computed(
  () =>
    !isFaceplate.value &&
    (partGroups?.value ?? []).some(
      (group) => group.memberIds.length > 1 && group.memberIds.includes(props.id)
    )
)

const canSolo = computed(() => isInstrument.value || props.data.kind === 'voice')
const inputLabel = computed(() => `${title.value} pattern input`)
const outputLabel = computed(() => `${title.value} pattern output`)
const nodeCode = computed(() =>
  generateStrudelFlowNodePattern(
    props.data,
    isInstrument.value || props.data.kind === 'function' ? '' : EFFECT_CODE_INPUT
  )
)

const onDataUpdate = (data: StrudelFlowNodeData): void => {
  emit('update', data)
}

const onMuteToggle = (): void => {
  emit('update', toggleStrudelFlowMute(props.data))
}

const onCodeToggle = (): void => {
  isCodeVisible.value = !isCodeVisible.value
  isMenuOpen.value = false
}

const onShowCode = (): void => {
  isMenuOpen.value = false
  emit('showCode', props.id)
}

const onRemove = (): void => {
  isMenuOpen.value = false
  emit('remove', props.id)
}
</script>

<template>
  <article
    class="strudel-flow-node"
    :class="{
      'strudel-flow-node--selected': selected,
      'strudel-flow-node--muted': isMuted,
      'strudel-flow-node--playing': isPlaying,
      'strudel-flow-node--faceplate': isFaceplate,
      'strudel-flow-node--section': isPartSection
    }"
    :data-node-kind="data.kind"
  >
    <StrudelFlowVisualPreview
      v-if="data.kind === 'visualizer' && data.placement === 'background'"
      :placement="data.placement"
      :widget-id="visualWidgetId"
    />
    <Handle
      v-if="!isInstrument"
      type="target"
      :position="Position.Left"
      class="strudel-flow-node__handle strudel-flow-node__handle--input"
      :aria-label="inputLabel"
    />
    <header class="strudel-flow-node__header">
      <h3 class="strudel-flow-node__title">{{ title }}</h3>
      <StrudelFlowMuteSolo
        :title="title"
        :is-muted="isMuted"
        :is-soloed="isSoloed === true"
        :can-mute="isInstrument"
        :can-solo="canSolo"
        button-class="strudel-flow-node__action"
        @solo="emit('solo', id)"
        @mute="onMuteToggle"
      />
      <button
        type="button"
        class="strudel-flow-node__action nodrag"
        :title="`${title} options`"
        :aria-label="`${title} options`"
        :aria-expanded="isMenuOpen"
        @pointerdown.stop
        @click.stop="isMenuOpen = !isMenuOpen"
        @keydown.escape="isMenuOpen = false"
      >
        <Ellipsis aria-hidden="true" />
      </button>
      <div v-if="isMenuOpen" class="strudel-flow-node__menu nodrag" role="menu">
        <button
          type="button"
          class="strudel-flow-node__menu-item"
          role="menuitem"
          @pointerdown.stop
          @click.stop="onCodeToggle"
        >
          <Code2 aria-hidden="true" />
          {{ isCodeVisible ? 'Hide code' : 'View code' }}
        </button>
        <button
          type="button"
          class="strudel-flow-node__menu-item"
          role="menuitem"
          @pointerdown.stop
          @click.stop="onShowCode"
        >
          <SquareCode aria-hidden="true" />
          Go to code
        </button>
        <button
          type="button"
          class="strudel-flow-node__menu-item strudel-flow-node__menu-item--danger"
          role="menuitem"
          @pointerdown.stop
          @click.stop="onRemove"
        >
          <Trash2 aria-hidden="true" />
          Remove
        </button>
      </div>
    </header>
    <pre v-if="isCodeVisible" class="strudel-flow-node__code nodrag">{{ nodeCode }}</pre>
    <div class="strudel-flow-node__body nodrag">
      <StrudelFlowVisualPreview
        v-if="data.kind === 'visualizer' && data.placement === 'inline'"
        :placement="data.placement"
        :widget-id="visualWidgetId"
      />
      <StrudelFlowCallList v-if="data.kind === 'effect'" :data="data" @update="onDataUpdate" />
      <component
        :is="NODE_CONTROLS[data.kind]"
        v-else
        :data="data"
        v-bind="controlProperties"
        @update="onDataUpdate"
      />
    </div>
    <Handle
      type="source"
      :position="Position.Right"
      class="strudel-flow-node__handle strudel-flow-node__handle--output"
      :aria-label="outputLabel"
    />
  </article>
</template>
