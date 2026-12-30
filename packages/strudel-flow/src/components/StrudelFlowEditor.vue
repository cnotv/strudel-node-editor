<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, shallowRef, watch } from 'vue'
import { ControlButton, Controls } from '@vue-flow/controls'
import { LayoutDashboard } from 'lucide-vue-next'
import { MiniMap } from '@vue-flow/minimap'
import { VueFlow } from '@vue-flow/core'
import type {
  Connection,
  GraphNode,
  NodeDragEvent,
  OnConnectStartParams,
  VueFlowStore
} from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import '@vue-flow/minimap/dist/style.css'
import '../styles/flowCanvas.scss'
import '../styles/machineFaceplate.scss'
import '../styles/partPanel.scss'
import '../styles/selectionToolbar.scss'
import StrudelFlowCable from './StrudelFlowCable.vue'
import StrudelFlowNode from './StrudelFlowNode.vue'
import StrudelFlowPartPanel from './StrudelFlowPartPanel.vue'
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
import { separateStrudelFlowNodes } from '../layout'
import { findStrudelFlowPartGroups } from '../partGroups'
import { stackStrudelFlowPartPanels } from '../partLayout'
import { drawStrudelFlowParts, resolveStrudelFlowPanelConnection } from '../drawParts'
import { planStrudelFlowSoloUpdates } from '../muteSolo'
import { isStrudelFlowInstrument } from '../nodeDefaults'
import { ADD_NODE_QUERY, buildAddNodeCommands } from '../commandPalette/addNodeCommands'
import {
  alignSelection,
  hasSelectedInstrument,
  muteSelection,
  willMuteSelection
} from '../groupActions'
import { readSignalPath } from '../signalPath'
import { readClipboardAction } from '../clipboardShortcut'
import { pasteSnapshot, readSelectionSnapshot } from '../nodeClipboard'
import type { StrudelFlowRack } from '../sets/types'
import { findStrudelFlowGuides } from '../alignmentGuides'
import { arrangeStrudelFlowNodes } from '../autoArrange'
import { isArrangeKey } from '../arrangeShortcut'
import { isAuditionKey, planAuditionEnd, planAuditionStart } from '../audition'
import { readFitRequest } from '../fitShortcut'
import { parseSavedViews, readViewRequest, withSavedView } from '../savedViews'
import { readStorage, writeStorage } from '../storage'
import { STRUDEL_FLOW_GRAPH_PROBLEMS } from './graphProblemsKey'
import StrudelFlowStarterPicker from './StrudelFlowStarterPicker.vue'
import { STRUDEL_FLOW_INSERT_INTO_CABLE } from './insertIntoCableKey'
import { readStrudelFlowGraphProblems } from '../graphProblems'
import {
  buildConnectedNodeCommands,
  buildInsertedNodeCommands,
  CONNECT_NODE_QUERY,
  INSERT_NODE_QUERY
} from '../commandPalette/connectedNodeCommands'
import { shouldOpenAddNodePicker } from '../commandPalette/addNodeShortcut'
import { buildNodeJumpCommands } from '../commandPalette/nodeJumpCommands'
import { registerPaletteCommands, usePaletteRegistry } from '../commandPalette/usePaletteRegistry'
import { STRUDEL_FLOW_NODE_DEFINITIONS } from '../nodeDefinitions'
import {
  STRUDEL_FLOW_CONNECTION_TARGET_CLASSES,
  STRUDEL_FLOW_PROBLEM_CABLE_CLASS,
  STRUDEL_FLOW_SIGNAL_PATH_CLASSES,
  STRUDEL_FLOW_VIEWS_STORAGE_KEY
} from '../config'
import { classifyConnectionTargets } from '../connectionTargets'
import { readStrudelFlowMinimapColor } from '../minimapColor'
import { isStrudelFlowSoloed } from '../solo'
import type {
  StrudelFlowAlignment,
  StrudelFlowBox,
  StrudelFlowGuides,
  StrudelFlowClipboardAction,
  StrudelFlowEdge,
  StrudelFlowGraph,
  StrudelFlowAuditionSnapshot,
  StrudelFlowNode as StrudelFlowNodeType,
  StrudelFlowNodeData,
  StrudelFlowNodeKind,
  StrudelFlowNodePosition,
  StrudelFlowNoteReader,
  StrudelFlowSampleGroup,
  StrudelFlowSavedViews,
  StrudelFlowViewRequest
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
  'insert-node': [edgeId: string, kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData]
  'add-node-after': [sourceNodeId: string, kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData]
  'add-node': [kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData]
  'save-rack': [nodeIds: string[]]
  'add-rack': [rack: StrudelFlowRack]
  'update:beatsPerMinute': [beatsPerMinute: number]
  'update:beatsPerCycle': [beatsPerCycle: number]
}>()

const partGroups = computed(() => findStrudelFlowPartGroups(props.nodes, props.edges))
provide(STRUDEL_FLOW_PART_GROUPS, partGroups)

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
// A part's nodes are left out of the canvas and drawn inside its panel, and the patch keeps them.
const drawn = computed(() => drawStrudelFlowParts(props.nodes, props.edges, partGroups.value))
const displayNodes = computed(() => [
  ...props.nodes.filter((node) => !drawn.value.hiddenNodeIds.includes(node.id)),
  ...drawn.value.panels
])

// While a cable is dragged from an output, the canvas shows which nodes would take it.
const draggedCableStart = computed(() => {
  const start = flowStore.value?.connectionStartHandle.value
  return start?.type === 'source' ? start.nodeId : null
})
const connectionTargetStates = computed(() => {
  const startNodeId = draggedCableStart.value
  if (startNodeId === null) {
    return {}
  }
  return classifyConnectionTargets(
    displayNodes.value.map((node) => node.id),
    startNodeId,
    (nodeId) =>
      isValidConnection({
        source: startNodeId,
        target: nodeId,
        sourceHandle: null,
        targetHandle: null
      })
  )
})
// With nodes selected, the canvas lights the path their sound travels and dims the rest.
const signalPath = computed(() => {
  const selected = flowStore.value?.getSelectedNodes.value.map(({ id }) => id) ?? []
  return selected.length === 0 ? null : readSignalPath(selected, drawn.value.edges)
})
const readSignalPathClass = (
  isOnPath: boolean,
  classes: { onPath: string; offPath: string }
): string => (isOnPath ? classes.onPath : classes.offPath)
// Vue Flow keeps a class it was once given when a later update leaves the key out, so a node
// with nothing to show says so with an empty class.
const readNodeClass = (nodeId: string): string => {
  const state = connectionTargetStates.value[nodeId]
  if (state !== undefined) {
    return STRUDEL_FLOW_CONNECTION_TARGET_CLASSES[state]
  }
  return signalPath.value === null
    ? ''
    : readSignalPathClass(
        signalPath.value.nodeIds.includes(nodeId),
        STRUDEL_FLOW_SIGNAL_PATH_CLASSES.node
      )
}
const canvasNodes = computed(() =>
  displayNodes.value.map((node) => ({ ...node, class: readNodeClass(node.id) }))
)
const readCableClass = (edgeId: string): string => {
  if (edgeId in graphProblems.value.cables) {
    return STRUDEL_FLOW_PROBLEM_CABLE_CLASS
  }
  return signalPath.value === null
    ? ''
    : readSignalPathClass(
        signalPath.value.edgeIds.includes(edgeId),
        STRUDEL_FLOW_SIGNAL_PATH_CLASSES.cable
      )
}
const canvasEdges = computed(() =>
  drawn.value.edges.map((edge) => ({ ...edge, class: readCableClass(edge.id) }))
)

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

const FOCUS_PADDING = 0.6
const FOCUS_MAX_ZOOM = 1
const FOCUS_DURATION_MS = 300

const focusNode = (nodeId: string): void => {
  const store = flowStore.value
  const target = store?.findNode(nodeId)
  if (store === null || target === undefined) {
    return
  }
  store.removeSelectedNodes(store.getSelectedNodes.value)
  store.addSelectedNodes([target])
  void store.fitView({
    nodes: [nodeId],
    padding: FOCUS_PADDING,
    maxZoom: FOCUS_MAX_ZOOM,
    duration: FOCUS_DURATION_MS
  })
}

const disposeNodeCommands = registerPaletteCommands(() =>
  buildNodeJumpCommands(displayNodes.value, focusNode)
)
onBeforeUnmount(disposeNodeCommands)

// A cable dropped on empty canvas asks which node should take it, so the palette lists the nodes
// that can, and picking one adds it and connects the cable.
const cableDroppedFrom = ref<string | null>(null)
const cableToInsertInto = ref<string | null>(null)

const onInsertIntoCable = (edgeId: string): void => {
  cableToInsertInto.value = edgeId
  openPalette(INSERT_NODE_QUERY)
}
provide(STRUDEL_FLOW_INSERT_INTO_CABLE, onInsertIntoCable)
const graphProblems = computed(() => readStrudelFlowGraphProblems(props.nodes, props.edges))
provide(STRUDEL_FLOW_GRAPH_PROBLEMS, graphProblems)

const disposeInsertedNodeCommands = registerPaletteCommands(() =>
  cableToInsertInto.value === null
    ? []
    : buildInsertedNodeCommands(
        STRUDEL_FLOW_NODE_DEFINITIONS,
        cableToInsertInto.value,
        (edgeId, kind, data) => emit('insert-node', edgeId, kind, data)
      )
)
onBeforeUnmount(disposeInsertedNodeCommands)
const hasCableConnected = ref(false)
const cableStartNodeId = ref<string | null>(null)

const onConnectStart = ({ nodeId, handleType }: OnConnectStartParams): void => {
  hasCableConnected.value = false
  cableStartNodeId.value =
    handleType === 'source' && nodeId !== undefined && props.nodes.some(({ id }) => id === nodeId)
      ? nodeId
      : null
}

const disposeConnectedNodeCommands = registerPaletteCommands(() =>
  cableDroppedFrom.value === null
    ? []
    : buildConnectedNodeCommands(
        STRUDEL_FLOW_NODE_DEFINITIONS,
        cableDroppedFrom.value,
        (sourceNodeId, kind, data) => emit('add-node-after', sourceNodeId, kind, data)
      )
)
onBeforeUnmount(disposeConnectedNodeCommands)

const disposeAddNodeCommands = registerPaletteCommands(() =>
  buildAddNodeCommands(STRUDEL_FLOW_NODE_DEFINITIONS, onAddNode)
)
onBeforeUnmount(disposeAddNodeCommands)

const { open: openPalette, isOpen: isPaletteOpen } = usePaletteRegistry()

watch(isPaletteOpen, (isOpen) => {
  if (!isOpen) {
    cableDroppedFrom.value = null
    cableToInsertInto.value = null
  }
})

const fitNodes = (nodeIds: string[]): void => {
  void flowStore.value?.fitView({
    nodes: nodeIds.length === 0 ? undefined : nodeIds,
    padding: FOCUS_PADDING,
    maxZoom: FOCUS_MAX_ZOOM,
    duration: FOCUS_DURATION_MS
  })
}

// A guide has to be as easy to catch zoomed out as zoomed in, so the reach is set on screen.
const GUIDE_SCREEN_DISTANCE = 6
const guides = ref<StrudelFlowGuides | null>(null)

const readBox = (node: GraphNode): StrudelFlowBox => ({
  x: node.position.x,
  y: node.position.y,
  width: node.dimensions.width,
  height: node.dimensions.height
})

const onNodeDrag = ({ node, nodes }: NodeDragEvent): void => {
  if (nodes.length !== 1) {
    guides.value = null
    return
  }
  const others = (flowStore.value?.getNodes.value ?? [])
    .filter((other) => other.id !== node.id && other.dimensions.width > 0)
    .map(readBox)
  const zoom = flowStore.value?.viewport.value.zoom ?? 1
  const found = findStrudelFlowGuides(readBox(node), others, GUIDE_SCREEN_DISTANCE / zoom)
  guides.value = found.guideX === null && found.guideY === null ? null : found
}

// Alt on release skips the snap, for a node that has to sit a few units off a line.
const onNodeDragStop = ({ node, nodes, event }: NodeDragEvent): void => {
  const found = guides.value
  guides.value = null
  const isAltHeld = 'altKey' in event && event.altKey
  if (found === null || nodes.length !== 1 || isAltHeld) {
    return
  }
  const snapped = { x: node.position.x + found.snapX, y: node.position.y + found.snapY }
  emit(
    'update:nodes',
    props.nodes.map((candidate) =>
      candidate.id === node.id ? { ...candidate, position: snapped } : candidate
    )
  )
}

// The guide lines are drawn over the canvas in screen units, so they follow pan and zoom.
const guideLines = computed(() => {
  const viewport = flowStore.value?.viewport.value
  if (guides.value === null || viewport === undefined) {
    return null
  }
  const { guideX, guideY } = guides.value
  return {
    left: guideX === null ? null : guideX * viewport.zoom + viewport.x,
    top: guideY === null ? null : guideY * viewport.zoom + viewport.y
  }
})

const ARRANGE_FIT_DELAY_MS = 120

const arrangeAll = (): void => {
  const measured = flowStore.value?.getNodes.value ?? []
  const sized = props.nodes.map((node) => ({
    ...node,
    dimensions: measured.find(({ id }) => id === node.id)?.dimensions ?? node.dimensions
  }))
  emit('update:nodes', arrangeStrudelFlowNodes(sized, props.edges))
  // Vue Flow applies the new positions a frame after the update, and a fit before that frames the old layout.
  setTimeout(() => fitNodes([]), ARRANGE_FIT_DELAY_MS)
}

const savedViews = ref<StrudelFlowSavedViews>(
  parseSavedViews(readStorage(STRUDEL_FLOW_VIEWS_STORAGE_KEY))
)

const applyViewRequest = ({ slot, action }: StrudelFlowViewRequest): void => {
  const store = flowStore.value
  if (store === null) {
    return
  }
  if (action === 'save') {
    const { x, y, zoom } = store.getViewport()
    savedViews.value = withSavedView(savedViews.value, slot, { x, y, zoom })
    writeStorage(STRUDEL_FLOW_VIEWS_STORAGE_KEY, JSON.stringify(savedViews.value))
    return
  }
  const view = savedViews.value[slot]
  if (view !== undefined) {
    void store.setViewport(view, { duration: FOCUS_DURATION_MS })
  }
}

// Copies live in the editor, not the system clipboard, because a node is not text; each paste of
// the same copy steps further from it.
const copiedNodes = ref<StrudelFlowGraph | null>(null)
const pasteCount = ref(0)

const selectOnCanvas = (nodeIds: string[]): void => {
  void nextTick(() => {
    const store = flowStore.value
    store?.removeSelectedNodes(store.getSelectedNodes.value)
    store?.addSelectedNodes(nodeIds.flatMap((nodeId) => store.findNode(nodeId) ?? []))
  })
}

const pasteGraph = (snapshot: StrudelFlowGraph, shiftCount: number): void => {
  const pasted = pasteSnapshot({ nodes: props.nodes, edges: props.edges }, snapshot, shiftCount)
  emit('update:nodes', pasted.nodes)
  emit('update:edges', pasted.edges)
  selectOnCanvas(pasted.newNodeIds)
}

const applyClipboardAction = (action: StrudelFlowClipboardAction): boolean => {
  const selection = readSelectionSnapshot(
    { nodes: props.nodes, edges: props.edges },
    selectedNodeIds.value
  )
  if (action === 'copy' && selection.nodes.length > 0) {
    copiedNodes.value = selection
    pasteCount.value = 0
    return true
  }
  if (action === 'duplicate' && selection.nodes.length > 0) {
    pasteGraph(selection, 0)
    return true
  }
  if (action === 'paste' && copiedNodes.value !== null) {
    pasteGraph(copiedNodes.value, pasteCount.value)
    pasteCount.value += 1
    return true
  }
  return false
}

const auditionSnapshot = ref<StrudelFlowAuditionSnapshot | null>(null)

const startAudition = (): boolean => {
  const selectedIds = flowStore.value?.getSelectedNodes.value.map(({ id }) => id) ?? []
  const plan =
    selectedIds.length === 1 ? planAuditionStart(props.nodes, props.edges, selectedIds[0]) : null
  if (plan === null) {
    return false
  }
  auditionSnapshot.value = plan.snapshot
  plan.updates.forEach((update) => emit('update-node', update.nodeId, update.data))
  return true
}

const endAudition = (): void => {
  const snapshot = auditionSnapshot.value
  if (snapshot === null) {
    return
  }
  auditionSnapshot.value = null
  planAuditionEnd(props.nodes, snapshot).forEach((update) =>
    emit('update-node', update.nodeId, update.data)
  )
}

const onShellKeyup = (event: KeyboardEvent): void => {
  if (event.key.toLowerCase() === 's') {
    endAudition()
  }
}

const applyViewShortcut = (event: KeyboardEvent): void => {
  const viewRequest = readViewRequest(event)
  if (viewRequest !== null) {
    event.preventDefault()
    applyViewRequest(viewRequest)
  }
}

const applyHeldKeyShortcut = (event: KeyboardEvent): boolean => {
  if (isArrangeKey(event)) {
    arrangeAll()
    return true
  }
  return isAuditionKey(event) && startAudition()
}

const onShellKeydown = (event: KeyboardEvent): void => {
  if (applyHeldKeyShortcut(event)) {
    event.preventDefault()
    return
  }
  if (shouldOpenAddNodePicker(event)) {
    event.preventDefault()
    openPalette(ADD_NODE_QUERY)
    return
  }
  const fitRequest = readFitRequest(
    event,
    flowStore.value?.getSelectedNodes.value.map(({ id }) => id) ?? [],
    props.playingNodeIds ?? []
  )
  if (fitRequest !== null) {
    event.preventDefault()
    fitNodes(fitRequest.nodeIds)
    return
  }
  const clipboardAction = readClipboardAction(event)
  if (clipboardAction !== null && applyClipboardAction(clipboardAction)) {
    event.preventDefault()
    return
  }
  applyViewShortcut(event)
}

const onConnectEnd = (event?: MouseEvent | TouchEvent): void => {
  const startedFrom = cableStartNodeId.value
  const isEmptyCanvas =
    event?.target instanceof Element && event.target.classList.contains('vue-flow__pane')
  if (startedFrom !== null && !hasCableConnected.value && isEmptyCanvas) {
    cableDroppedFrom.value = startedFrom
    openPalette(CONNECT_NODE_QUERY)
  }
}

const onShellDoubleClick = (event: MouseEvent): void => {
  if (event.target instanceof Element && event.target.classList.contains('vue-flow__pane')) {
    openPalette(ADD_NODE_QUERY)
  }
}

// A node renders taller than the layout expected when it holds an open accordion or a long
// pattern, so once the canvas has measured them, anything left underneath moves clear.
const hasPositionChanged = (
  first: { position: StrudelFlowNodePosition },
  second: { position: StrudelFlowNodePosition }
): boolean => first.position.x !== second.position.x || first.position.y !== second.position.y

// A moved panel carries its nodes with it, since the patch positions the nodes and not the panel.
const separateMeasuredNodes = (): void => {
  const measured = flowStore.value?.getNodes.value ?? []
  const stacked = stackStrudelFlowPartPanels(partGroups.value, measured)
  const separated = separateStrudelFlowNodes(stacked)
  const moves = separated.flatMap((node) => {
    const original = measured.find((candidate) => candidate.id === node.id)
    return original !== undefined && hasPositionChanged(node, original)
      ? [
          {
            id: node.id,
            x: node.position.x - original.position.x,
            y: node.position.y - original.position.y
          }
        ]
      : []
  })
  if (moves.length > 0) {
    emit(
      'update:nodes',
      props.nodes.map((node) => {
        const move = moves.find(
          (candidate) =>
            candidate.id === node.id ||
            partGroups.value.some(
              (group) => group.id === candidate.id && group.memberIds.includes(node.id)
            )
        )
        return move === undefined
          ? node
          : { ...node, position: { x: node.position.x + move.x, y: node.position.y + move.y } }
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
  canUseStrudelFlowConnection(
    resolveStrudelFlowPanelConnection(connection, drawn.value.panels),
    props.nodes,
    props.edges
  )

const onConnect = (connection: Connection): void => {
  hasCableConnected.value = true
  const resolved = resolveStrudelFlowPanelConnection(connection, drawn.value.panels)
  if (isValidConnection(connection)) {
    emit('connect', resolved.source, resolved.target)
  }
}

// A panel moved by the user carries its nodes by the same distance; the panel itself is not in
// the patch, so its position is only ever worked out from them.
const onNodesUpdated = (nodes: StrudelFlowNodeType[]): void => {
  const panelMoves = drawn.value.panels.flatMap((panel) => {
    const moved = nodes.find((candidate) => candidate.id === panel.id)
    return moved === undefined
      ? []
      : [
          {
            memberIds: panel.data.group.memberIds,
            x: moved.position.x - panel.position.x,
            y: moved.position.y - panel.position.y
          }
        ]
  })
  const placed = props.nodes.map((node) => {
    const move = panelMoves.find((candidate) => candidate.memberIds.includes(node.id))
    return move === undefined
      ? (nodes.find((candidate) => candidate.id === node.id) ?? node)
      : { ...node, position: { x: node.position.x + move.x, y: node.position.y + move.y } }
  })
  emit('update:nodes', placed)
}

// The canvas draws rewired cables for a part, so only a cable it dropped is a change to the
// patch; passing its own edges back would replace the real ones.
const onEdgesUpdated = (edges: StrudelFlowEdge[]): void => {
  const keptIds = edges.map((edge) => edge.id)
  const removedIds = drawn.value.edges.map((edge) => edge.id).filter((id) => !keptIds.includes(id))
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

const isPartSoloed = (members: StrudelFlowNodeType[]): boolean => {
  const instrument = members.find((member) => isStrudelFlowInstrument(member.data))
  return instrument !== undefined && isStrudelFlowSoloed(props.nodes, props.edges, instrument.id)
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

const hasInstrumentSelected = computed(() =>
  hasSelectedInstrument(props.nodes, selectedNodeIds.value)
)
const muteLabel = computed(() =>
  willMuteSelection(props.nodes, selectedNodeIds.value) ? 'Mute' : 'Unmute'
)

const muteSelected = (): void => {
  emit('update:nodes', muteSelection(props.nodes, selectedNodeIds.value))
}

const alignSelected = (alignment: StrudelFlowAlignment): void => {
  emit('update:nodes', alignSelection(props.nodes, selectedNodeIds.value, alignment))
}

const deleteSelection = (): void => {
  selectedNodeIds.value.forEach(onNodeRemoved)
}

const openRadialMenu = (): void => {
  radialMenu.value?.open()
}
</script>

<template>
  <div
    ref="shell"
    class="strudel-flow-editor-shell"
    tabindex="0"
    @contextmenu.prevent="openRadialMenu"
    @keydown="onShellKeydown"
    @keyup="onShellKeyup"
    @focusout="endAudition"
    @dblclick="onShellDoubleClick"
  >
    <VueFlow
      class="strudel-flow-editor"
      :nodes="canvasNodes"
      :edges="canvasEdges"
      :default-edge-options="DEFAULT_EDGE_OPTIONS"
      :delete-key-code="DELETE_KEYS"
      :edges-updatable="false"
      :fit-view-on-init="true"
      :zoom-on-double-click="false"
      :connect-on-click="true"
      :is-valid-connection="isValidConnection"
      :min-zoom="0.2"
      :max-zoom="2"
      @update:nodes="onNodesUpdated"
      @node-drag="onNodeDrag"
      @node-drag-stop="onNodeDragStop"
      @update:edges="onEdgesUpdated"
      @connect="onConnect"
      @connect-start="onConnectStart"
      @connect-end="onConnectEnd"
      @pane-ready="onPaneReady"
      @nodes-initialized="onNodesInitialized"
    >
      <Controls>
        <ControlButton
          class="strudel-flow-arrange"
          title="Arrange nodes in signal order (Shift+A)"
          aria-label="Arrange nodes in signal order"
          @click="arrangeAll"
        >
          <LayoutDashboard aria-hidden="true" />
        </ControlButton>
      </Controls>
      <MiniMap
        class="strudel-flow-minimap"
        pannable
        zoomable
        :node-color="readStrudelFlowMinimapColor"
        :node-stroke-color="readStrudelFlowMinimapColor"
      />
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
      <template #node-partPanel="panelProperties">
        <StrudelFlowPartPanel
          :group="panelProperties.data.group"
          :members="panelProperties.data.members"
          :is-soloed="isPartSoloed(panelProperties.data.members)"
          :sample-groups="sampleGroups ?? []"
          :voice-groups="voiceGroups ?? []"
          @update="onNodeUpdated"
          @solo="onNodeSoloed"
          @remove="onNodeRemoved"
          @show-code="emit('show-code', $event)"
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
      <button
        v-if="hasInstrumentSelected"
        type="button"
        class="strudel-flow-selection__action"
        @click="muteSelected"
      >
        {{ muteLabel }}
      </button>
      <button type="button" class="strudel-flow-selection__action" @click="alignSelected('left')">
        Align left
      </button>
      <button type="button" class="strudel-flow-selection__action" @click="alignSelected('top')">
        Align top
      </button>
      <button type="button" class="strudel-flow-selection__action" @click="deleteSelection">
        Delete
      </button>
    </div>
    <StrudelFlowStarterPicker v-if="nodes.length === 0" @pick="emit('add-rack', $event)" />
    <div v-if="guideLines !== null" class="strudel-flow-guides" aria-hidden="true">
      <span
        v-if="guideLines.left !== null"
        class="strudel-flow-guides__line strudel-flow-guides__line--vertical"
        :style="{ left: `${guideLines.left}px` }"
      />
      <span
        v-if="guideLines.top !== null"
        class="strudel-flow-guides__line strudel-flow-guides__line--horizontal"
        :style="{ top: `${guideLines.top}px` }"
      />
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
