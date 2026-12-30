<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { STRUDEL_FLOW_GRAPH_PROBLEMS } from './graphProblemsKey'
import StrudelFlowNodeHint from './StrudelFlowNodeHint.vue'
import { Handle, Position } from '@vue-flow/core'
import { CircleHelp, Code2, Ellipsis, SquareCode, Trash2 } from 'lucide-vue-next'
import StrudelFlowMuteSolo from './StrudelFlowMuteSolo.vue'
import StrudelFlowNodeBody from './StrudelFlowNodeBody.vue'
import StrudelFlowActivityLight from './StrudelFlowActivityLight.vue'
import StrudelFlowNodePresets from './StrudelFlowNodePresets.vue'
import StrudelFlowNodeTitle from './StrudelFlowNodeTitle.vue'
import { readStrudelFlowNodeTitle, renameStrudelFlowNode } from '../nodeLabel'
import { applyPreset } from '../nodePresets'
import { useNodePresets } from '../useNodePresets'
import { isStrudelFlowDataMuted, toggleStrudelFlowMute } from '../muteSolo'
import StrudelFlowVisualPreview from './controls/StrudelFlowVisualPreview.vue'
import { isStrudelFlowFaceplate } from '../faceplate'
import { isStrudelFlowInstrument } from '../nodeDefaults'
import { getStrudelFlowNodeDefinition } from '../nodeDefinitions'
import { generateStrudelFlowNodePattern } from '../nodePatterns'
import { STRUDEL_FLOW_VISUALIZER_WIDGET_IDS } from './visualizerWidgetIdsKey'
import type { StrudelFlowNodeData, StrudelFlowNodePreset, StrudelFlowSampleGroup } from '../types'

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

const EFFECT_CODE_INPUT = 'pattern'

const isMenuOpen = ref(false)
const isCodeVisible = ref(false)
const isHintVisible = ref(false)

const definition = computed(() => getStrudelFlowNodeDefinition(props.data))
// A function node is named by the code it wraps, so only the other kinds take a label.
const isRenamable = computed(() => props.data.kind !== 'function')
const title = computed(() =>
  props.data.kind === 'function'
    ? props.data.name
    : readStrudelFlowNodeTitle(props.data, definition.value.title)
)
const visualizerWidgetIds = inject(STRUDEL_FLOW_VISUALIZER_WIDGET_IDS, null)
const visualWidgetId = computed(() => visualizerWidgetIds?.value[props.id] ?? null)
const graphProblems = inject(STRUDEL_FLOW_GRAPH_PROBLEMS, null)
const problem = computed(() => graphProblems?.value.nodes[props.id] ?? null)
const isInstrument = computed(() => isStrudelFlowInstrument(props.data))
const isMuted = computed(() => isStrudelFlowDataMuted(props.data))
// A machine or a drum kit is drawn as one hardware panel, so the node adds no card around it.
const isFaceplate = computed(() => isStrudelFlowFaceplate(props.data))

// A function node is a call written in code, which a preset of its own settings would only restate.
const canSavePresets = computed(() => props.data.kind !== 'function')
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

const presets = useNodePresets(() => props.data)

const onApplyPreset = (preset: StrudelFlowNodePreset): void => {
  emit('update', applyPreset(props.data, preset))
  isMenuOpen.value = false
}

const onRename = (text: string): void => {
  emit('update', renameStrudelFlowNode(props.data, text, definition.value.title))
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
      'strudel-flow-node--problem': problem !== null,
      'strudel-flow-node--playing': isPlaying,
      'strudel-flow-node--faceplate': isFaceplate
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
      <StrudelFlowActivityLight
        v-if="isInstrument"
        :is-playing="isPlaying === true"
        :is-muted="isMuted"
      />
      <StrudelFlowNodeTitle :title="title" :is-renamable="isRenamable" @rename="onRename" />
      <button
        type="button"
        class="strudel-flow-node__action nodrag"
        :title="`What ${title} does`"
        :aria-label="`What ${title} does`"
        :aria-expanded="isHintVisible"
        @pointerdown.stop
        @click.stop="isHintVisible = !isHintVisible"
      >
        <CircleHelp aria-hidden="true" />
      </button>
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
        <StrudelFlowNodePresets
          v-if="canSavePresets"
          :presets="presets.fitting.value"
          @apply="onApplyPreset"
          @save="presets.save"
          @remove="presets.remove"
        />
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
    <StrudelFlowNodeHint
      v-if="isHintVisible"
      :description="definition.description"
      :code="nodeCode"
    />
    <p v-if="problem !== null" class="strudel-flow-node__problem" role="alert">{{ problem }}</p>
    <pre v-if="isCodeVisible" class="strudel-flow-node__code nodrag">{{ nodeCode }}</pre>
    <div class="strudel-flow-node__body nodrag">
      <StrudelFlowNodeBody
        :id="id"
        :data="data"
        :sample-groups="sampleGroups"
        :voice-groups="voiceGroups"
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
