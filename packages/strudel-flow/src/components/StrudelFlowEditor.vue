<script setup lang="ts">
import { computed, nextTick, provide, ref, shallowRef, watch } from 'vue'
import { Controls } from '@vue-flow/controls'
import { VueFlow } from '@vue-flow/core'
import type { Connection, VueFlowStore } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import '../styles/flowCanvas.scss'
import '../styles/machineFaceplate.scss'
import '../styles/partGroup.scss'
import '../styles/selectionToolbar.scss'
import StrudelFlowCable from './StrudelFlowCable.vue'
import StrudelFlowNode from './StrudelFlowNode.vue'
import StrudelFlowPartGroupCard from './StrudelFlowPartGroupCard.vue'
import StrudelFlowRadialMenu from './StrudelFlowRadialMenu.vue'
import StrudelFlowToolbar from './StrudelFlowToolbar.vue'
import { getStrudelFlowVisualizerWidgetIds } from '../compileStrudelFlow'
import { STRUDEL_FLOW_REFERENCE } from '../config'
import { STRUDEL_FLOW_PART_GROUPS } from './partGroupsKey'
import { STRUDEL_FLOW_OVERLAY_TARGET } from './overlayTargetKey'
import { STRUDEL_FLOW_PREVIEW_SOUND } from './previewSoundKey'
import { STRUDEL_FLOW_VISUALIZER_WIDGET_IDS } from './visualizerWidgetIdsKey'
import { STRUDEL_FLOW_NOTATION_CONTEXT } from './notation/notationContextKey'
import { findStrudelFlowNotesSound } from '../notationPick'
import { canUseStrudelFlowConnection } from '../connections'
import { foldStrudelFlowPartGroups } from '../foldPartGroups'
import { separateStrudelFlowNodes } from '../layout'
import { findStrudelFlowPartGroups } from '../partGroups'
import { planStrudelFlowSoloUpdates } from '../muteSolo'
import { isStrudelFlowSoloed } from '../solo'
import type {
  StrudelFlowEdge,
  StrudelFlowNode as StrudelFlowNodeType,
  StrudelFlowNodeData,
  StrudelFlowNodeKind,
  StrudelFlowNoteReader,
  StrudelFlowSampleGroup
} from '../types'

const props = defineProps<{
  nodes: StrudelFlowNodeType[]
  edges: StrudelFlowEdge[]
  beatsPerMinute: number
  beatsPerCycle: number
  /** Every sample the host can play, for the Samples and Beats nodes to pick from. */
  sampleGroups?: StrudelFlowSampleGroup[]
  /** Every synth and instrument the host can play, for the Voice node to pick from. */
  voiceGroups?: StrudelFlowSampleGroup[]
  /** Reads a Notes node's pattern into bars, for its notation; without it only the text shows. */
  noteReader?: StrudelFlowNoteReader
  /** Plays a sound by name when one is picked; without it picking is silent. */
  previewSound?: (soundName: string) => void
  /** The nodes whose notes sound now, outlined like the code editor outlines the playing token. */
  playingNodeIds?: string[]
}>()

const emit = defineEmits<{
  'update:nodes': [nodes: StrudelFlowNodeType[]]
  'update:edges': [edges: StrudelFlowEdge[]]
  connect: [sourceNodeId: string, targetNodeId: string]
  'update-node': [nodeId: string, data: StrudelFlowNodeData]
  'remove-node': [nodeId: string]
  'show-code': [nodeId: string]
  'add-node': [kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData]
  'save-rack': [nodeIds: string[]]
  'update:beatsPerMinute': [beatsPerMinute: number]
  'update:beatsPerCycle': [beatsPerCycle: number]
}>()

const openGroupIds = ref<string[]>([])
const partGroups = computed(() => findStrudelFlowPartGroups(props.nodes, props.edges))
provide(STRUDEL_FLOW_PART_GROUPS, partGroups)
const folded = computed(() =>
  foldStrudelFlowPartGroups(props.nodes, props.edges, partGroups.value, openGroupIds.value)
)

// An open part sits where its nodes were laid out, which can be far from its card, so the
// canvas moves to it; closing returns to the whole song.
const MEASURE_DELAY_MILLISECONDS = 300
const toggleGroup = (groupId: string): void => {
  const isOpening = !openGroupIds.value.includes(groupId)
  openGroupIds.value = isOpening
    ? [...openGroupIds.value, groupId]
    : openGroupIds.value.filter((openId) => openId !== groupId)
  const group = partGroups.value.find((candidate) => candidate.id === groupId)
  // Vue Flow measures the revealed nodes a moment after they appear, and fitting earlier frames
  // only the ones it has sized so far.
  setTimeout(() => {
    void flowStore.value?.fitView({
      padding: 0.2,
      ...(isOpening && group !== undefined ? { nodes: [groupId, ...group.memberIds] } : {})
    })
  }, MEASURE_DELAY_MILLISECONDS)
}

const DEFAULT_EDGE_OPTIONS = { type: 'strudel' }

const shell = ref<HTMLElement | null>(null)
provide(STRUDEL_FLOW_OVERLAY_TARGET, shell)
provide(STRUDEL_FLOW_PREVIEW_SOUND, (soundName: string) => props.previewSound?.(soundName))

provide(
  STRUDEL_FLOW_VISUALIZER_WIDGET_IDS,
  computed(() => getStrudelFlowVisualizerWidgetIds(props.nodes, props.edges))
)

provide(
  STRUDEL_FLOW_NOTATION_CONTEXT,
  computed(() => ({
    readNoteBars: props.noteReader ?? null,
    beatsPerCycle: props.beatsPerCycle,
    soundOf: (nodeId: string) => findStrudelFlowNotesSound(nodeId, props.nodes, props.edges)
  }))
)

const radialMenu = ref<{ open: () => void } | null>(null)
// Shallow, so the store's own refs, such as its node list, stay refs.
const flowStore = shallowRef<VueFlowStore | null>(null)
// A folded part's nodes are left out of the canvas rather than hidden: Vue Flow measures a node
// when it appears, so nodes revealed later are sized correctly, and the patch keeps them all.
const displayNodes = computed(() => [
  ...props.nodes.filter((node) => !folded.value.hiddenNodeIds.includes(node.id)),
  ...folded.value.cards
])

const fitAfterNodesMeasured = ref(false)
const DELETE_KEYS = ['Backspace', 'Delete']

// A node added by the palette or the radial menu may land below the fold; frame it for the user.
watch(
  () => props.nodes.length,
  (length, previousLength) => {
    if (length <= previousLength) {
      return
    }
    fitAfterNodesMeasured.value = true
    void nextTick(() => flowStore.value?.fitView({ padding: 0.2 }))
  }
)

const onPaneReady = (store: VueFlowStore): void => {
  flowStore.value = store
}

// A node renders taller than the layout expected when it holds an open accordion or a long
// pattern, so once the canvas has measured them, anything left underneath moves clear.
const hasPositionChanged = (first: StrudelFlowNodeType, second: StrudelFlowNodeType): boolean =>
  first.position.x !== second.position.x || first.position.y !== second.position.y

const separateMeasuredNodes = (): void => {
  const measured = (flowStore.value?.getNodes.value ?? []).filter(
    (node) => node.type !== 'partGroup'
  )
  const separated = separateStrudelFlowNodes(measured)
  const hasMoved = separated.some(
    (node, index) =>
      node.position.x !== measured[index]?.position.x ||
      node.position.y !== measured[index]?.position.y
  )
  if (hasMoved) {
    emit(
      'update:nodes',
      props.nodes.map((node) => {
        const settled = separated.find((moved) => moved.id === node.id)
        return settled !== undefined &&
          settled.position !== node.position &&
          hasPositionChanged(settled, node)
          ? { ...node, position: settled.position }
          : node
      })
    )
  }
}

const measuredSizes = computed(() =>
  (flowStore.value?.getNodes.value ?? [])
    .map((node) => `${node.dimensions.width}x${node.dimensions.height}`)
    .join()
)

watch(measuredSizes, () => nextTick(separateMeasuredNodes))

const onNodesInitialized = (): void => {
  separateMeasuredNodes()
  if (!fitAfterNodesMeasured.value) {
    return
  }
  fitAfterNodesMeasured.value = false
  void flowStore.value?.fitView({ padding: 0.2 })
}

const isValidConnection = (connection: Connection): boolean =>
  canUseStrudelFlowConnection(connection, props.nodes, props.edges)

const onConnect = (connection: Connection): void => {
  if (isValidConnection(connection)) {
    emit('connect', connection.source, connection.target)
  }
}

// The cards exist only to draw the canvas, and the nodes it was not given keep their place.
const onNodesUpdated = (nodes: StrudelFlowNodeType[]): void => {
  const drawn = nodes.filter((node) => node.type !== 'partGroup')
  emit(
    'update:nodes',
    props.nodes.map((node) => drawn.find((candidate) => candidate.id === node.id) ?? node)
  )
}

// The canvas draws rewired cables for a folded part, so only a cable it dropped is a change to
// the patch; passing its own edges back would replace the real ones.
const onEdgesUpdated = (edges: StrudelFlowEdge[]): void => {
  const keptIds = edges.map((edge) => edge.id)
  const removedIds = folded.value.edges.map((edge) => edge.id).filter((id) => !keptIds.includes(id))
  if (removedIds.length > 0) {
    emit(
      'update:edges',
      props.edges.filter((edge) => !removedIds.includes(edge.id))
    )
  }
}

const onNodeUpdated = (nodeId: string, data: StrudelFlowNodeData): void => {
  emit('update-node', nodeId, data)
}

const onNodeSoloed = (nodeId: string): void => {
  planStrudelFlowSoloUpdates(props.nodes, props.edges, nodeId).forEach((update) => {
    emit('update-node', update.nodeId, update.data)
  })
}

const onNodeRemoved = (nodeId: string): void => {
  emit('remove-node', nodeId)
}

const onAddNode = (kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData): void => {
  emit('add-node', kind, data)
}

const MIN_NODES_FOR_RACK = 2
const selectedNodeIds = computed(
  () => flowStore.value?.getSelectedNodes.value.map((node) => node.id) ?? []
)

const deleteSelection = (): void => {
  selectedNodeIds.value.forEach(onNodeRemoved)
}

const openRadialMenu = (): void => {
  radialMenu.value?.open()
}
</script>

<template>
  <div ref="shell" class="strudel-flow-editor-shell" @contextmenu.prevent="openRadialMenu">
    <VueFlow
      class="strudel-flow-editor"
      :nodes="displayNodes"
      :edges="folded.edges"
      :default-edge-options="DEFAULT_EDGE_OPTIONS"
      :delete-key-code="DELETE_KEYS"
      :edges-updatable="false"
      :fit-view-on-init="true"
      :connect-on-click="true"
      :is-valid-connection="isValidConnection"
      :min-zoom="0.2"
      :max-zoom="2"
      @update:nodes="onNodesUpdated"
      @update:edges="onEdgesUpdated"
      @connect="onConnect"
      @pane-ready="onPaneReady"
      @nodes-initialized="onNodesInitialized"
    >
      <Controls />
      <template #node-strudel="nodeProperties">
        <StrudelFlowNode
          :id="nodeProperties.id"
          :data="nodeProperties.data"
          :selected="nodeProperties.selected"
          :sample-groups="sampleGroups ?? []"
          :voice-groups="voiceGroups ?? []"
          :is-soloed="isStrudelFlowSoloed(nodes, edges, nodeProperties.id)"
          :is-playing="playingNodeIds?.includes(nodeProperties.id) ?? false"
          @update="onNodeUpdated(nodeProperties.id, $event)"
          @solo="onNodeSoloed"
          @remove="onNodeRemoved"
          @show-code="emit('show-code', $event)"
        />
      </template>
      <template #node-partGroup="groupProperties">
        <StrudelFlowPartGroupCard
          :group="groupProperties.data.group"
          :is-open="groupProperties.data.isOpen"
          @toggle="toggleGroup"
        />
      </template>
      <template #edge-strudel="edgeProperties">
        <StrudelFlowCable v-bind="edgeProperties" />
      </template>
    </VueFlow>
    <div
      v-if="selectedNodeIds.length >= MIN_NODES_FOR_RACK"
      class="strudel-flow-selection"
      role="toolbar"
      aria-label="Selected nodes"
    >
      <span class="strudel-flow-selection__count">{{ selectedNodeIds.length }} selected</span>
      <button
        type="button"
        class="strudel-flow-selection__action"
        @click="emit('save-rack', selectedNodeIds)"
      >
        Save as rack
      </button>
      <button type="button" class="strudel-flow-selection__action" @click="deleteSelection">
        Delete
      </button>
    </div>
    <StrudelFlowToolbar
      :beats-per-minute="beatsPerMinute"
      :beats-per-cycle="beatsPerCycle"
      @update:beats-per-minute="emit('update:beatsPerMinute', $event)"
      @update:beats-per-cycle="emit('update:beatsPerCycle', $event)"
    />
    <StrudelFlowRadialMenu ref="radialMenu" @add="onAddNode" />
    <p class="strudel-flow-credit">
      After
      <a :href="STRUDEL_FLOW_REFERENCE.url" target="_blank" rel="noopener">
        {{ STRUDEL_FLOW_REFERENCE.name }}
      </a>
      by
      <a :href="STRUDEL_FLOW_REFERENCE.authorUrl" target="_blank" rel="noopener">
        {{ STRUDEL_FLOW_REFERENCE.author }}
      </a>
    </p>
  </div>
</template>
