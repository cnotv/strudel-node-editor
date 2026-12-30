<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch
} from 'vue'
import {
  Blocks,
  AArrowDown,
  AArrowUp,
  Braces,
  Cable,
  CircleHelp,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Code,
  Github,
  PanelBottomClose,
  PanelBottomOpen,
  Guitar,
  Mic,
  Music,
  Settings,
  Sparkles,
  Terminal,
  TextWrap,
  ScanEye,
  ListTree,
  Redo2,
  Undo2,
  Upload,
  Workflow,
  X
} from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import IconButton from '../components/IconButton.vue'
import { useCodeHistory } from './useCodeHistory'
import TransportControls from '../components/TransportControls.vue'
import SongTitle from './SongTitle.vue'
import SongSwitcher from './SongSwitcher.vue'
import { neighbourSongId } from './songSwitcher'
import { useRecentSongs } from './useRecentSongs'
import { useSectionMarkers } from './useSectionMarkers'
import { readCodeFontKeyAction } from './codeAppearance'
import { buildEditorPaletteCommands } from './editorPaletteCommands'
import ShortcutSheet from './ShortcutSheet.vue'
import ReviewChangeDialog from './ReviewChangeDialog.vue'
import { usePendingChange } from './usePendingChange'
import { useSheetDrag } from './useSheetDrag'
import { ELECTRO_TUNES } from './songs'
import { useCodeAppearance, useStepHighlight } from './useCodeAppearance'
import { applyTheme, readStoredTheme } from './themeSetting'
import { readRailBadges } from './railBadges'
import { describeDiagnostics } from './diagnosticsMessage'
import ToastStack from './ToastStack.vue'
import { readShortcutAction } from './shortcuts'
import { useToasts } from './useToasts'
import { toSavedPatternId } from './savedPatterns'
import { Button } from '../components/ui/button'
import { clampDrawerWidth, readBeatsPerMinute } from './drawerWidth'
import { Toggle } from '../components/ui/toggle'
import {
  FLOW_SYNC_DELAY_MS,
  STRUDEL_DRAWER_KEY_STEP,
  STRUDEL_MIN_QUEUE_TO_SKIP,
  STRUDEL_BEATS_PER_CYCLE,
  STRUDEL_DOCUMENTATION_URL,
  STRUDEL_OFFICIAL_DOCUMENTATION_URL,
  STRUDEL_ENGINE_URL,
  STRUDEL_LICENSE,
  STRUDEL_REPOSITORY_URL,
  STRUDEL_THEME_STORAGE_KEY
} from './config'
import { readStorage } from '../utils/storage'
import {
  findStrudelFlowNodeCode,
  findStrudelFlowPlayingNodeIds,
  getStrudelFlowNodeCodeRanges,
  planStrudelFlowSoloUpdates,
  toggleStrudelFlowMute,
  registerPaletteCommands,
  StrudelFlowCommandPalette,
  useStrudelFlow
} from '@webgamekit/strudel-flow'
import { useStrudelEditor } from './useStrudelEditor'
import { useMediaSession } from './useMediaSession'
import { readLegacyStrudelAnchor, readStrudelAddress, writeStrudelAddress } from './strudelAddress'
import { useStrudelHints } from './hints/useStrudelHints'
import { readStrudelNoteBars } from './noteBars'
import { useStrudelSounds } from './useStrudelSounds'
import { previewStrudelSound } from './strudelPlayback'
import type {
  StrudelCodeBlock,
  StrudelCodeDiagnostic,
  StrudelEditorMode,
  StrudelExample,
  StrudelShortcutAction,
  StrudelShortcutFocus,
  StrudelSourceRange,
  StrudelTabId,
  StrudelTimelineLane
} from './types'
import type {
  StrudelFlowNodeData,
  StrudelFlowNodeKind,
  StrudelFlowRack
} from '@webgamekit/strudel-flow'
import FlowTab from './tabs/FlowTab.vue'
import InstrumentsTab from './tabs/InstrumentsTab.vue'
import ComposeTab from './tabs/ComposeTab.vue'
import HintsTab from './tabs/HintsTab.vue'
import OutlineTab from './tabs/OutlineTab.vue'
import { readCodeBlocks, toggleBlockMute } from './codeOutline'
import SetsTab from './tabs/SetsTab.vue'
import RackNameDialog from './sets/RackNameDialog.vue'
import { userSets } from './sets/userSets'
import PatternLibrary from './tabs/PatternLibrary.vue'
import { splitStrudelFiles, watchLaunchedFiles } from './strudelFile'
import ImportTab from './tabs/ImportTab.vue'
import MidiTab from './tabs/MidiTab.vue'
import { isInstrument } from '@webgamekit/bass-midi'
import type { Instrument } from '@webgamekit/bass-midi'
import BassTab from './tabs/BassTab.vue'
import StrudelCodeEditor from './StrudelCodeEditor.vue'
import DiagnosticsBar from './DiagnosticsBar.vue'
import ExportTab from './tabs/ExportTab.vue'
import ConsoleTab from './tabs/ConsoleTab.vue'
import SettingsTab from './tabs/SettingsTab.vue'
import { useRemoteDatabase } from './useRemoteDatabase'
import StrudelTimeline from './timeline/StrudelTimeline.vue'
import { attachLaneControls } from './timeline/laneControls'
import { pickDefinitionRange } from './timeline/pickDefinitionRange'
import { findVariableDefinition } from './codeEditor/findVariableDefinition'

// Vue Flow is a large canvas library and only loads when the player opens flow mode.
const StrudelFlowEditor = defineAsyncComponent(() =>
  import('@webgamekit/strudel-flow').then((module) => module.StrudelFlowEditor)
)

// The host side of the editor: `v-model:code` for the code, and the saved songs after a save or
// a delete, so an app listing songs never polls the storage key.
const hostCode = defineModel<string>('code')
const emit = defineEmits<{
  saved: [savedSongs: StrudelExample[]]
}>()

const { isHighlightingSteps, toggleStepHighlight } = useStepHighlight()

const {
  patternCode,
  currentSong,
  selectedExampleId,
  editorStatus,
  isLoading,
  errorMessage,
  electroTunes,
  queuedPatterns,
  queuePosition,
  queuePattern,
  removeQueuedPattern,
  skipSong,
  playQueuedPattern,
  logEntries,
  appendLog,
  activeTab,
  isExportOpen,
  tabList,
  selectPattern,
  savedPatterns,
  savePattern,
  deleteSavedPattern,
  updatePatternCode,
  playPattern,
  playLoadedPattern,
  loadPatternCode,
  stopPattern,
  setActiveTab,
  clearLogEntries,
  attachEditor,
  transcriptionStatus,
  transcriptionProgress,
  importedTranscriptions,
  transcribedCode,
  transcriptionWarnings,
  transcriptionError,
  addVisualizer,
  transcribeFiles,
  removeTranscription,
  addTranscription,
  exportStatus,
  exportError,
  exportPattern,
  cancelExport,
  repetitionCycles,
  measureRepetition,
  checkCode,
  loadTranscription,
  playheadCycle,
  timelineBars,
  lanes,
  loopMeasured,
  volume,
  cyclesPerSecond,
  seekToCycle,
  rewind,
  loopEnabled,
  loopRegion,
  setLoopRegion,
  holdPlayingPosition,
  playingCode,
  playingSourceOffsets
} = useStrudelEditor({
  isStepHighlightOn: () => isHighlightingSteps.value,
  // The address names the pattern on screen, so it follows the queue.
  onQueueAdvance: (patternId) => {
    editorMode.value = 'code'
    void router.replace({ query: writeStrudelAddress(route.query, { patternId }) })
  }
})

const { undo, redo, canUndo, canRedo } = useCodeHistory(patternCode)

// A host-given code replaces the stored one; either way the host hears the code on screen.
watch(
  hostCode,
  (code) => {
    if (code !== undefined && code !== patternCode.value) patternCode.value = code
  },
  { immediate: true }
)
watch(
  patternCode,
  (code) => {
    hostCode.value = code
  },
  { immediate: true }
)

const {
  nodes: flowNodes,
  edges: flowEdges,
  beatsPerMinute: flowBeatsPerMinute,
  beatsPerCycle: flowBeatsPerCycle,
  compilation: flowCompilation,
  resetPatch: resetFlowPatch,
  addNode: addFlowNode,
  addNodeAfter: addFlowNodeAfter,
  insertNodeIntoCable: insertFlowNodeIntoCable,
  addRack: addFlowRack,
  updateNodeData: updateFlowNodeData,
  removeNode: removeFlowNode,
  connectNodes: connectFlowNodes,
  setBeatsPerMinute: setFlowBeatsPerMinute,
  setBeatsPerCycle: setFlowBeatsPerCycle,
  loadCode: loadFlowCode
} = useStrudelFlow()

const editorMode = ref<StrudelEditorMode>('code')
const flowNodeCodeRanges = computed(() =>
  getStrudelFlowNodeCodeRanges(playingCode.value, flowNodes.value, flowEdges.value)
)
const playingFlowNodeIds = computed(() =>
  editorMode.value === 'flow'
    ? findStrudelFlowPlayingNodeIds(
        flowNodeCodeRanges.value,
        playingSourceOffsets.value,
        flowNodes.value,
        flowEdges.value
      )
    : []
)
// A watcher rather than a computed, because a muted instrument keeps the lane it had, which
// takes the lanes this produced last time.
const timelineLanes = shallowRef<StrudelTimelineLane[]>([])
watch(
  [lanes, playingCode, flowNodes, flowEdges],
  () => {
    timelineLanes.value = attachLaneControls(
      lanes.value,
      playingCode.value,
      flowNodes.value,
      flowEdges.value,
      timelineLanes.value
    )
  },
  { immediate: true, deep: true }
)

// In code mode the canvas is not writing the code, so a change made from the timeline does.
const writeFlowChangeToCode = (): void => {
  const compiledCode = flowCompilation.value.code
  if (editorMode.value === 'code' && compiledCode.length > 0) {
    updatePatternCode(compiledCode)
  }
}

const onTimelineLaneMuted = (nodeId: string): void => {
  const target = flowNodes.value.find((node) => node.id === nodeId)
  if (target !== undefined) {
    updateFlowNodeData(nodeId, toggleStrudelFlowMute(target.data))
    writeFlowChangeToCode()
  }
}

const onTimelineLaneSoloed = (nodeId: string): void => {
  planStrudelFlowSoloUpdates(flowNodes.value, flowEdges.value, nodeId).forEach((update) =>
    updateFlowNodeData(update.nodeId, update.data)
  )
  writeFlowChangeToCode()
}
const { soundEntries, sampleGroups, voiceGroups, loadSounds } = useStrudelSounds()

// The sound list registers the whole library, so it loads only once something shows it.
watch(
  [activeTab, editorMode],
  ([tabId, mode]) => {
    if (tabId === 'bass' || mode === 'flow') {
      void loadSounds()
    }
  },
  { immediate: true }
)

const previewSound = (soundName: string, soundType: string): void => {
  // A sound that cannot play is written to the Console tab rather than left silent unexplained.
  previewStrudelSound(soundName, soundType).catch((error: unknown) =>
    appendLog(
      `Could not play ${soundName}: ${error instanceof Error ? error.message : String(error)}`,
      'error'
    )
  )
}

// An instrument preset is listed before it has rendered, so a sound missing from the loaded
// list is still played, as a sample; the preview renders the preset first.
const onFlowSoundPreview = (soundName: string): void => {
  const soundEntry = soundEntries.value.find((entry) => entry.name === soundName)
  previewSound(soundName, soundEntry?.type ?? 'sample')
}
let replayTimer: number | null = null
let codeParseTimer: number | null = null

const clearTimer = (timer: number | null): null => {
  if (timer !== null) {
    window.clearTimeout(timer)
  }
  return null
}

const scheduleReplay = (): void => {
  replayTimer = clearTimer(replayTimer)
  replayTimer = window.setTimeout(() => {
    replayTimer = null
    if (editorStatus.value === 'playing' || editorStatus.value === 'error') {
      void playPattern()
    }
  }, FLOW_SYNC_DELAY_MS)
}

// Editing while the pattern sounds, or after it failed, plays the new code once typing pauses,
// as the canvas already does; a stopped pattern stays stopped.
watch(patternCode, scheduleReplay)

// The flow writes its compilation into the code; that text is already the graph.
const isFlowEcho = (code: string): boolean => code === flowCompilation.value.code

// Code is the source of truth: once typing pauses on code that parses, the graph follows it. A
// stored patch that already writes the code on screen is kept as it is, so the generic function
// nodes it holds survive a reload.
if (flowCompilation.value.code !== patternCode.value) {
  loadFlowCode(patternCode.value)
}
watch(patternCode, (code) => {
  codeParseTimer = clearTimer(codeParseTimer)
  if (isFlowEcho(code)) {
    return
  }
  codeParseTimer = window.setTimeout(() => {
    codeParseTimer = null
    loadFlowCode(code)
  }, FLOW_SYNC_DELAY_MS)
})

// Opening the canvas mid-pause shows the code as typed, never a graph a moment behind it.
const openFlowMode = (): void => {
  if (codeParseTimer !== null) {
    codeParseTimer = clearTimer(codeParseTimer)
    loadFlowCode(patternCode.value)
  }
  editorMode.value = 'flow'
}

// Every change made on the canvas, keyboard deletes included, writes the code and re-plays it.
// A patch that cannot compile keeps the last playable code and shows its error instead.
watch(
  () => flowCompilation.value.code,
  (compiledCode) => {
    if (editorMode.value !== 'flow' || compiledCode.length === 0) {
      return
    }
    codeParseTimer = clearTimer(codeParseTimer)
    if (compiledCode !== patternCode.value) {
      updatePatternCode(compiledCode)
    }
    scheduleReplay()
  }
)

const flowErrorMessage = computed(() =>
  editorMode.value === 'flow' ? flowCompilation.value.errorMessage : null
)

const {
  pendingChange,
  isReviewingEdits,
  toggleReviewingEdits,
  proposeChange,
  applyPendingChange,
  discardPendingChange
} = usePendingChange(() => patternCode.value, updatePatternCode)

const reviewedHintTitle = ref('Hint')
const { musicStyles, pickedStyleId, styleDetection, hints, pickStyle, applyHint } = useStrudelHints(
  patternCode,
  (nextCode) => proposeChange(reviewedHintTitle.value, nextCode)
)

const onHintApplied = (hintId: string): void => {
  reviewedHintTitle.value = hints.value.find((hint) => hint.id === hintId)?.title ?? 'Hint'
  applyHint(hintId)
}

const route = useRoute()
const router = useRouter()

const findTab = (tabName: string | undefined): StrudelTabId | undefined =>
  tabList.find((tab) => tab.id === tabName)?.id

// The address names a pattern and a drawer tab apart, so a link can open both, and Back steps
// through them. Each is applied only when it changes, so moving between tabs never reloads
// the pattern over edits made since it was picked.
// `import` and `export` were tabs of their own before Songs, and shared links still name them.
const loadAddressedTab = (tabName: string | undefined): void => {
  if (tabName === 'export') isExportOpen.value = true
  const isMergedTab = tabName === 'import' || tabName === 'export'
  setActiveTab(findTab(isMergedTab ? 'songs' : tabName) ?? null)
}

const loadAddressedPattern = (patternId: string | undefined): void => {
  if (patternId !== undefined && selectPattern(patternId)) {
    editorMode.value = 'code'
  }
}

// Only a change of mode is acted on, so the address echoing the mode back never loops.
const loadAddressedMode = (modeName: string | undefined): void => {
  const mode = modeName === 'flow' ? 'flow' : 'code'
  if (mode !== editorMode.value) {
    onEditorModeChange(mode)
  }
}

const addressedInstrument = computed(() => {
  const { instrumentName } = readStrudelAddress(route.query)
  return isInstrument(instrumentName) ? instrumentName : undefined
})

const onInstrumentPicked = (instrumentName: Instrument): void => {
  void router.replace({ query: writeStrudelAddress(route.query, { instrumentName }) })
}

const isSwitchedOn = (value: string | undefined): boolean =>
  value !== undefined && value !== '0' && value !== 'false'

const isAdvancedBass = computed(() => isSwitchedOn(readStrudelAddress(route.query).advancedName))

const isDemoInput = computed(() => isSwitchedOn(readStrudelAddress(route.query).demoName))

watch(() => readStrudelAddress(route.query).tabName, loadAddressedTab)
watch(() => readStrudelAddress(route.query).patternId, loadAddressedPattern)
watch(() => readStrudelAddress(route.query).modeName, loadAddressedMode)

watch(editorMode, (mode) => {
  void router.replace({
    query: writeStrudelAddress(route.query, { modeName: mode === 'flow' ? 'flow' : undefined })
  })
})

// Replaced rather than pushed, so the toolbar never fills Back with drawers opened and closed.
watch(activeTab, (tabId) => {
  void router.replace({ query: writeStrudelAddress(route.query, { tabName: tabId ?? undefined }) })
})

const loadAddress = (): void => {
  const legacyAddress = readLegacyStrudelAnchor(route.hash, [
    ...tabList.map((tab) => tab.id),
    'import',
    'export'
  ])
  if (legacyAddress !== null) {
    void router.replace({ query: writeStrudelAddress(route.query, legacyAddress), hash: '' })
    return
  }
  const { patternId, tabName, modeName } = readStrudelAddress(route.query)
  loadAddressedTab(tabName)
  loadAddressedPattern(patternId)
  loadAddressedMode(modeName)
}

const onPatternSelected = (patternId: string): void => {
  if (selectPattern(patternId)) {
    editorMode.value = 'code'
    void playLoadedPattern()
  }
}

const { showToast } = useToasts()

const librarySongs = computed(() => [...ELECTRO_TUNES, ...savedPatterns.value])
const recentSongIds = useRecentSongs(selectedExampleId)
const { markers: sectionMarkers, addMarker, removeMarker } = useSectionMarkers(selectedExampleId)
const recentSongs = computed(() =>
  recentSongIds.value.flatMap((songId) => librarySongs.value.find(({ id }) => id === songId) ?? [])
)
const canStepSong = computed(() => librarySongs.value.length > 1)

const onSongStepped = (direction: -1 | 1): void => {
  const neighbourId = neighbourSongId(
    librarySongs.value.map(({ id }) => id),
    selectedExampleId.value,
    direction
  )
  if (neighbourId !== null) {
    onPatternSelected(neighbourId)
  }
}

const onDeleteSavedPattern = (savedPatternId: string): void => {
  deleteSavedPattern(savedPatternId)
  emit('saved', savedPatterns.value)
}

const onSavePattern = (name: string): void => {
  const trimmedName = name.trim()
  const savedPatternId = toSavedPatternId(trimmedName)
  const isNewSave = !savedPatterns.value.some(({ id }) => id === savedPatternId)
  savePattern(name)
  emit('saved', savedPatterns.value)
  if (trimmedName.length === 0) {
    return
  }
  // A save that replaced an older one has nothing to give back, so it only informs.
  showToast(
    isNewSave
      ? {
          message: `Saved ${trimmedName}`,
          actionLabel: 'Undo',
          onAction: () => onDeleteSavedPattern(savedPatternId)
        }
      : { message: `Saved ${trimmedName}` }
  )
}

const savedAtLabel = ref('')

const onSaveCurrentSong = (name: string): void => {
  onSavePattern(name)
  selectPattern(toSavedPatternId(name))
  savedAtLabel.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

watch(exportStatus, (status) => {
  if (status === 'done') {
    showToast({ message: 'Export finished' })
  }
  if (status === 'error') {
    showToast({ message: exportError.value })
  }
})

onMounted(loadAddress)
onMounted(() => void useRemoteDatabase().connectSaved())

const onPlayRequested = (): void => {
  if (flowErrorMessage.value !== null) {
    return
  }
  void playPattern()
}

const onSkipRequested = (step: -1 | 1): void => {
  rewind()
  void skipSong(step)
}

const onQueuedPicked = (queueIndex: number): void => {
  rewind()
  void playQueuedPattern(queueIndex)
}

const onStopRequested = (): void => {
  void stopPattern()
  rewind()
}

// A pause is a stop that keeps where it was, so the next Play carries on from there.
const onPauseRequested = (): void => {
  holdPlayingPosition()
  void stopPattern()
}

useMediaSession({
  isPlaying: () => editorStatus.value === 'playing',
  songTitle: () => queuedPatterns.value[queuePosition.value]?.label ?? 'Strudel',
  canSkip: () => queuedPatterns.value.length >= STRUDEL_MIN_QUEUE_TO_SKIP,
  onPlay: onPlayRequested,
  onPause: onPauseRequested,
  onStop: onStopRequested,
  onSkip: onSkipRequested
})

// CodeMirror claims Ctrl+. itself while the code has focus; this covers flow mode and the
// timeline, and skips what CodeMirror already handled so a stop never runs twice.
const isTypingInField = (event: KeyboardEvent): boolean =>
  event.target instanceof HTMLElement &&
  (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName))

// Outside a text field the song's own history answers Ctrl or Cmd plus Z; inside one, the field
// keeps its own undo, and the code editor routes it to the same history itself.
const onUndoRedoKeydown = (event: KeyboardEvent): void => {
  if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || isTypingInField(event)) {
    return
  }
  const key = event.key.toLowerCase()
  if (key !== 'z' && key !== 'y') {
    return
  }
  event.preventDefault()
  ;(key === 'y' || event.shiftKey ? redo : undo)()
}

const { codeFontOffset, isCodeWrapping, changeCodeFont, toggleCodeWrap, codeAppearanceStyle } =
  useCodeAppearance()

applyTheme(document.documentElement, readStoredTheme(readStorage(STRUDEL_THEME_STORAGE_KEY)))

const isShortcutSheetOpen = ref(false)

const readShortcutFocus = (event: KeyboardEvent): StrudelShortcutFocus => {
  const target = event.target instanceof HTMLElement ? event.target : null
  return {
    isTyping: isTypingInField(event),
    isOnCanvas: target?.closest('.vue-flow') != null,
    isOnControl: target?.closest('button, a[href], summary, [role="button"]') != null
  }
}

const runShortcutAction = (action: StrudelShortcutAction): void => {
  if (action.type === 'toggleShortcuts') {
    isShortcutSheetOpen.value = !isShortcutSheetOpen.value
    return
  }
  if (isShortcutSheetOpen.value) {
    return
  }
  const actions: Record<
    Exclude<StrudelShortcutAction['type'], 'toggleShortcuts' | 'openPanel'>,
    () => void
  > = {
    playPause: () => (editorStatus.value === 'playing' ? onPauseRequested() : onPlayRequested()),
    stop: onStopRequested,
    toggleLoop: () => {
      loopEnabled.value = !loopEnabled.value
    },
    save: () =>
      currentSong.value === null ? setActiveTab('songs') : onSaveCurrentSong(currentSong.value.name)
  }
  if (action.type === 'openPanel') {
    const tool = visibleTools[action.panelNumber - 1]
    if (tool !== undefined) {
      toggleDrawer(tool.id)
    }
    return
  }
  actions[action.type]()
}

const disposePaletteCommands = registerPaletteCommands(() =>
  buildEditorPaletteCommands({
    panels: visibleTools,
    songs: librarySongs.value,
    isPlaying: editorStatus.value === 'playing',
    isLoopOn: loopEnabled.value,
    openPanel: setActiveTab,
    playSong: onPatternSelected,
    playOrPause: () => runShortcutAction({ type: 'playPause' }),
    stop: onStopRequested,
    toggleLoop: () => runShortcutAction({ type: 'toggleLoop' }),
    saveSong: () => runShortcutAction({ type: 'save' }),
    openExport,
    showShortcuts: () => {
      isShortcutSheetOpen.value = true
    }
  })
)
onBeforeUnmount(disposePaletteCommands)

// Text size keys belong to the code only while it has focus; elsewhere they stay the browser's zoom.
const onCodeFontKeydown = (event: KeyboardEvent): void => {
  const fontAction = readCodeFontKeyAction(event)
  if (
    fontAction !== null &&
    event.target instanceof HTMLElement &&
    event.target.closest('.cm-editor')
  ) {
    event.preventDefault()
    changeCodeFont(fontAction)
  }
}

const onShortcutKeydown = (event: KeyboardEvent): void => {
  if (event.defaultPrevented) {
    return
  }
  onCodeFontKeydown(event)
  const action = readShortcutAction(event, readShortcutFocus(event))
  if (action !== null) {
    event.preventDefault()
    runShortcutAction(action)
  }
}

const onWindowKeydown = (event: KeyboardEvent): void => {
  onUndoRedoKeydown(event)
  onShortcutKeydown(event)
  if (event.defaultPrevented || !(event.ctrlKey || event.altKey) || event.key !== '.') {
    return
  }
  event.preventDefault()
  onStopRequested()
}

onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))

// The first code file replaces what is on screen without playing it, since an opened file is
// read before it is played; any audio or score files beside it are still transcribed.
const openStrudelFile = async (file: File): Promise<void> => {
  loadPatternCode(await file.text())
  editorMode.value = 'code'
  appendLog(`Opened ${file.name}`)
}

const onFilesChosen = (chosenFiles: File[]): void => {
  const { strudelFiles, otherFiles } = splitStrudelFiles(chosenFiles)
  if (strudelFiles.length > 0) {
    void openStrudelFile(strudelFiles[0])
  }
  if (otherFiles.length > 0) {
    void transcribeFiles(otherFiles)
  }
}

onMounted(() => watchLaunchedFiles(onFilesChosen))

const onEditorModeChange = (mode: string): void => {
  if (mode === 'flow') {
    openFlowMode()
    return
  }
  editorMode.value = 'code'
}

const isConsoleDocked = ref(false)
const hasDrawer = computed(() => activeTab.value !== null || isConsoleDocked.value)

const toggleDrawer = (tabId: StrudelTabId): void => {
  if (tabId === 'console' && isConsoleDocked.value) {
    isConsoleDocked.value = false
    setActiveTab('console')
    return
  }
  setActiveTab(activeTab.value === tabId ? null : tabId)
}

const dockConsole = (): void => {
  isConsoleDocked.value = true
  setActiveTab(null)
}

const drawerWidth = ref<number | null>(null)
const drawerElement = ref<HTMLElement | null>(null)
const {
  sheetSnap,
  isDragging: isSheetDragging,
  sheetStyle,
  onGrabberDown,
  onGrabberMove,
  onGrabberUp,
  onGrabberCancel,
  toggleSnap: toggleSheetSnap
} = useSheetDrag(() => setActiveTab(null))

const drawerStyle = computed(() =>
  drawerWidth.value === null ? undefined : { '--strudel-drawer-width': `${drawerWidth.value}px` }
)

const resizeDrawerTo = (requestedWidth: number): void => {
  drawerWidth.value = clampDrawerWidth(requestedWidth, window.innerWidth)
}

const onDrawerHandleKey = (event: KeyboardEvent): void => {
  const direction = { ArrowLeft: 1, ArrowRight: -1 }[event.key]
  if (direction === undefined) {
    return
  }
  event.preventDefault()
  const currentWidth = drawerWidth.value ?? drawerElement.value?.getBoundingClientRect().width ?? 0
  resizeDrawerTo(currentWidth + direction * STRUDEL_DRAWER_KEY_STEP)
}

const onDrawerHandleDrag = (event: PointerEvent): void => {
  const handle = event.currentTarget as HTMLElement
  const drawerRight = drawerElement.value?.getBoundingClientRect().right ?? window.innerWidth
  const moveHandle = (moveEvent: PointerEvent): void => {
    resizeDrawerTo(drawerRight - moveEvent.clientX)
  }
  const releaseHandle = (): void => {
    handle.removeEventListener('pointermove', moveHandle)
    handle.removeEventListener('pointerup', releaseHandle)
  }
  handle.setPointerCapture(event.pointerId)
  handle.addEventListener('pointermove', moveHandle)
  handle.addEventListener('pointerup', releaseHandle)
}

const tempoBeatsPerMinute = computed(() =>
  editorMode.value === 'flow'
    ? flowBeatsPerMinute.value
    : readBeatsPerMinute(cyclesPerSecond.value, STRUDEL_BEATS_PER_CYCLE)
)

const onFlowAddNode = (kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData): void => {
  addFlowNode(kind, data)
  writeFlowChangeToCode()
}

const onFlowAddRack = (rack: StrudelFlowRack): void => {
  addFlowRack(rack)
  writeFlowChangeToCode()
}

const rackNodeIds = ref<string[] | null>(null)

const saveRack = (name: string): void => {
  userSets.saveRack(name, flowNodes.value, flowEdges.value, rackNodeIds.value ?? [])
  rackNodeIds.value = null
}

const onFlowReset = (): void => {
  resetFlowPatch()
  void stopPattern()
  updatePatternCode('')
}

const toolbarTools = [
  { id: 'songs', label: 'Songs', group: 'Create', icon: Music },
  { id: 'midi', label: 'MIDI', group: 'Create', icon: Cable },
  { id: 'instrument', label: 'Instrument', group: 'Create', icon: Mic },
  { id: 'synth', label: 'Synth', group: 'Create', icon: Guitar },
  { id: 'compose', label: 'Compose', group: 'Create', icon: Sparkles },
  { id: 'sets', label: 'Sets', group: 'Create', icon: Blocks },
  { id: 'flow', label: 'Functions', group: 'Shape', icon: Braces },
  { id: 'outline', label: 'Outline', group: 'Shape', icon: ListTree },
  { id: 'hints', label: 'Hints', group: 'Shape', icon: CircleHelp },
  { id: 'console', label: 'Console', group: 'System', icon: Terminal },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings }
] as const satisfies {
  id: StrudelTabId
  label: string
  group: string
  icon: unknown
  wideOnly?: boolean
}[]

const isTimelineCollapsed = ref(false)

const openExport = (): void => {
  setActiveTab('songs')
  isExportOpen.value = true
}

const startsToolGroup = (toolIndex: number): boolean =>
  toolIndex === 0 || toolbarTools[toolIndex].group !== toolbarTools[toolIndex - 1].group

const visibleTools = toolbarTools

const railBadges = computed(() => readRailBadges(logEntries.value, hints.value.length))

type ImportPanelId = 'music' | 'import'

const importPanel = ref<ImportPanelId>('music')
const importPanels = [
  { id: 'music', label: 'Music', icon: Music },
  { id: 'import', label: 'Import', icon: Upload }
] as const satisfies { id: ImportPanelId; label: string; icon: unknown }[]

const drawerTitle = computed(() => tabList.find((tab) => tab.id === activeTab.value)?.label ?? '')

const codeEditor = ref<InstanceType<typeof StrudelCodeEditor> | null>(null)
const codeDiagnostics = ref<StrudelCodeDiagnostic[]>([])
const fixRequestId = ref(0)

const showDiagnostic = (diagnostic: StrudelCodeDiagnostic): void => {
  codeEditor.value?.selectRange(diagnostic.from, diagnostic.to)
}

const requestAiFix = (): void => {
  fixRequestId.value += 1
  setActiveTab('compose')
}

const diagnosticErrorText = computed(() =>
  describeDiagnostics(
    codeDiagnostics.value,
    editorStatus.value === 'error' ? errorMessage.value : ''
  )
)

// The flow keeps its graph, so switching back after looking at the code shows the same patch.
const onShowNodeCode = async (nodeId: string): Promise<void> => {
  const range = findStrudelFlowNodeCode(patternCode.value, flowNodes.value, flowEdges.value, nodeId)
  onEditorModeChange('code')
  await nextTick()
  if (range !== null) {
    codeEditor.value?.selectRange(range.from, range.to)
  }
}

// Ctrl or Cmd plus click on a variable jumps to where it is declared, as in VS Code.
const onCodeModifierClick = (position: number): void => {
  const definition = findVariableDefinition(patternCode.value, position)
  if (definition !== null) {
    codeEditor.value?.selectRange(definition.from, definition.to)
  }
}

const showCodeEditor = async (): Promise<void> => {
  onEditorModeChange('code')
  await nextTick()
}

const onSelectTimelineNote = async (
  ranges: StrudelSourceRange[],
  laneName: string
): Promise<void> => {
  const range = pickDefinitionRange(ranges, laneName, patternCode.value)
  await showCodeEditor()
  if (range !== null) {
    codeEditor.value?.selectRange(range.from, range.to)
  }
}

// A whole statement reads as the instrument's code, where the span alone is a bare string.
const onSelectTimelineLane = async (
  ranges: StrudelSourceRange[],
  laneName: string
): Promise<void> => {
  const range = pickDefinitionRange(ranges, laneName, patternCode.value)
  if (range === null) {
    return
  }
  const code = patternCode.value
  const lineStart = code.lastIndexOf('\n', range.from - 1) + 1
  const lineEnd = code.indexOf('\n', range.to)
  await showCodeEditor()
  codeEditor.value?.selectRange(lineStart, lineEnd === -1 ? code.length : lineEnd)
}

const codeBlocks = computed(() => readCodeBlocks(patternCode.value))

const jumpToBlock = async (block: StrudelCodeBlock): Promise<void> => {
  await showCodeEditor()
  const firstLineEnd = patternCode.value.indexOf('\n', block.from)
  codeEditor.value?.selectRange(block.from, firstLineEnd === -1 ? block.to : firstLineEnd)
}

const muteBlock = (block: StrudelCodeBlock): void =>
  updatePatternCode(toggleBlockMute(patternCode.value, block))

const onFlowNodesConnected = (sourceNodeId: string, targetNodeId: string): void => {
  connectFlowNodes(sourceNodeId, targetNodeId)
}

// Before unmounting, while the code editor and its canvas are still there to clear.
onBeforeUnmount(() => {
  replayTimer = clearTimer(replayTimer)
  codeParseTimer = clearTimer(codeParseTimer)
  void stopPattern()
})
</script>

<template>
  <div
    class="strudel-editor pt-nav"
    :class="{ 'strudel-editor--drawer-open': hasDrawer }"
    :style="drawerStyle"
  >
    <header class="strudel-editor__top-bar">
      <div class="strudel-editor__identity">
        <span class="strudel-editor__brand">Strudel</span>
        <SongTitle
          v-if="currentSong !== null"
          class="strudel-editor__song"
          :name="currentSong.name"
          :is-edited="currentSong.isEdited"
          :saved-at-label="savedAtLabel"
          @save="onSaveCurrentSong(currentSong.name)"
          @rename="onSaveCurrentSong"
        />
        <SongSwitcher
          v-if="currentSong !== null"
          class="strudel-editor__song-switcher"
          :recent-songs="recentSongs"
          :current-song-id="selectedExampleId"
          :can-step="canStepSong"
          @select="onPatternSelected"
          @step="onSongStepped"
        />
      </div>
      <TransportControls
        :volume="volume"
        :loop-enabled="loopEnabled"
        :is-playing="editorStatus === 'playing'"
        :is-loading="isLoading"
        :can-skip="queuedPatterns.length >= STRUDEL_MIN_QUEUE_TO_SKIP"
        @play="onPlayRequested"
        @pause="onPauseRequested"
        @stop="onStopRequested"
        @skip="onSkipRequested"
        @update:loop-enabled="loopEnabled = $event"
        @update:volume="volume = $event"
      >
        <span class="strudel-editor__tempo" title="Tempo">{{ tempoBeatsPerMinute }} BPM</span>
      </TransportControls>
      <div class="strudel-editor__top-bar-end">
        <slot name="actions" />
        <Button
          class="strudel-editor__export-action"
          size="sm"
          title="Export"
          aria-label="Export"
          @click="openExport"
        >
          Export
        </Button>
      </div>
    </header>

    <nav class="strudel-editor__toolbar" role="toolbar" aria-label="Editor tools">
      <template v-for="(tool, toolIndex) in visibleTools" :key="tool.id">
        <span v-if="startsToolGroup(toolIndex)" class="strudel-editor__tool-group">
          {{ tool.group }}
        </span>
        <Button
          variant="ghost"
          size="sm"
          class="strudel-editor__tool"
          :class="{
            'icon-btn--active': activeTab === tool.id,
            'strudel-editor__tool--wide-only': 'wideOnly' in tool
          }"
          :title="toolIndex < 9 ? `${tool.label} (Alt+${toolIndex + 1})` : tool.label"
          :aria-label="tool.label"
          :aria-describedby="railBadges[tool.id] ? `tool-badge-${tool.id}` : undefined"
          :aria-pressed="activeTab === tool.id"
          @click="toggleDrawer(tool.id)"
        >
          <component :is="tool.icon" aria-hidden="true" />
          <span class="strudel-editor__tool-label">{{ tool.label }}</span>
          <span v-if="railBadges[tool.id]" :id="`tool-badge-${tool.id}`" hidden>
            {{ railBadges[tool.id]?.description }}
          </span>
          <span
            v-if="railBadges[tool.id]"
            class="strudel-editor__tool-badge"
            :class="{ 'strudel-editor__tool-badge--error': tool.id === 'console' }"
            aria-hidden="true"
          >
            {{ railBadges[tool.id]?.text }}
          </span>
        </Button>
      </template>
    </nav>

    <section class="strudel-editor__code" aria-label="Code">
      <header class="strudel-editor__code-header">
        <IconButton
          size="md"
          variant="ghost"
          :title="isTimelineCollapsed ? 'Expand timeline' : 'Collapse timeline'"
          :aria-label="isTimelineCollapsed ? 'Expand timeline' : 'Collapse timeline'"
          :aria-pressed="isTimelineCollapsed"
          @click="isTimelineCollapsed = !isTimelineCollapsed"
        >
          <ChevronUp v-if="isTimelineCollapsed" aria-hidden="true" />
          <ChevronDown v-else aria-hidden="true" />
        </IconButton>
        <Toggle
          class="strudel-editor__mode"
          :model-value="editorMode === 'flow'"
          aria-label="Flow editor"
          :title="
            editorMode === 'flow' ? 'Flow editor: switch to code' : 'Code editor: switch to flow'
          "
          @update:model-value="onEditorModeChange($event ? 'flow' : 'code')"
        >
          <Workflow v-if="editorMode === 'flow'" aria-hidden="true" />
          <Code v-else aria-hidden="true" />
        </Toggle>
        <IconButton
          size="md"
          variant="ghost"
          title="Smaller text"
          aria-label="Smaller text"
          @click="changeCodeFont('smaller')"
        >
          <AArrowDown aria-hidden="true" />
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          title="Larger text"
          aria-label="Larger text"
          @click="changeCodeFont('larger')"
        >
          <AArrowUp aria-hidden="true" />
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          :active="isCodeWrapping"
          :title="isCodeWrapping ? 'Long lines wrap' : 'Long lines scroll'"
          :aria-label="isCodeWrapping ? 'Stop wrapping long lines' : 'Wrap long lines'"
          :aria-pressed="isCodeWrapping"
          @click="toggleCodeWrap"
        >
          <TextWrap aria-hidden="true" />
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          :active="isHighlightingSteps"
          :title="isHighlightingSteps ? 'Playing steps are boxed' : 'Playing steps are not boxed'"
          :aria-label="isHighlightingSteps ? 'Stop boxing playing steps' : 'Box playing steps'"
          :aria-pressed="isHighlightingSteps"
          @click="toggleStepHighlight"
        >
          <ScanEye aria-hidden="true" />
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          title="Undo"
          aria-label="Undo"
          :disabled="!canUndo"
          @click="undo"
        >
          <Undo2 aria-hidden="true" />
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          title="Redo"
          aria-label="Redo"
          :disabled="!canRedo"
          @click="redo"
        >
          <Redo2 aria-hidden="true" />
        </IconButton>
      </header>
      <DiagnosticsBar
        v-if="editorMode === 'code'"
        :diagnostics="codeDiagnostics"
        :evaluation-error="editorStatus === 'error' ? errorMessage : ''"
        @goto="showDiagnostic"
        @fix="requestAiFix"
      />
      <StrudelCodeEditor
        v-show="editorMode === 'code'"
        ref="codeEditor"
        class="strudel-editor__code-editor"
        :style="codeAppearanceStyle"
        :code="patternCode"
        @update:code="updatePatternCode"
        @evaluate="onPlayRequested"
        @stop="onStopRequested"
        @undo="undo"
        @redo="redo"
        @modifier-click="onCodeModifierClick"
        @diagnostics="codeDiagnostics = $event"
        @ready="attachEditor"
      />
      <div v-if="editorMode === 'flow'" class="strudel-editor__flow">
        <StrudelFlowEditor
          v-model:nodes="flowNodes"
          v-model:edges="flowEdges"
          :beats-per-minute="flowBeatsPerMinute"
          :beats-per-cycle="flowBeatsPerCycle"
          :note-reader="readStrudelNoteBars"
          :sample-groups="sampleGroups"
          :voice-groups="voiceGroups"
          :preview-sound="onFlowSoundPreview"
          :playing-node-ids="playingFlowNodeIds"
          @connect="onFlowNodesConnected"
          @update-node="updateFlowNodeData"
          @remove-node="removeFlowNode"
          @show-code="onShowNodeCode"
          @add-node="addFlowNode"
          @add-node-after="addFlowNodeAfter"
          @insert-node="insertFlowNodeIntoCable"
          @add-rack="onFlowAddRack"
          @save-rack="rackNodeIds = $event"
          @update:beats-per-minute="setFlowBeatsPerMinute"
          @update:beats-per-cycle="setFlowBeatsPerCycle"
        />
      </div>
      <RackNameDialog v-if="rackNodeIds !== null" @save="saveRack" @cancel="rackNodeIds = null" />
      <p v-if="flowErrorMessage !== null" class="strudel-editor__error" role="alert">
        {{ flowErrorMessage }}
      </p>
      <p v-if="editorStatus === 'error'" class="strudel-editor__error" role="alert">
        {{ errorMessage || 'Pattern failed to evaluate.' }}
      </p>
      <StrudelTimeline
        v-show="!isTimelineCollapsed"
        :playhead-cycle="playheadCycle"
        :timeline-bars="timelineBars"
        :lanes="timelineLanes"
        :lanes-measured="loopMeasured"
        :cycles-per-second="cyclesPerSecond"
        :steps-per-cycle="editorMode === 'flow' ? flowBeatsPerCycle : STRUDEL_BEATS_PER_CYCLE"
        :is-playing="editorStatus === 'playing'"
        :is-loading="isLoading"
        :loop-region="loopRegion"
        :section-markers="sectionMarkers"
        @seek="seekToCycle"
        @set-loop-region="setLoopRegion"
        @add-section="addMarker"
        @remove-section="removeMarker"
        @play="onPlayRequested"
        @select-note="onSelectTimelineNote"
        @select-lane="onSelectTimelineLane"
        @mute-lane="onTimelineLaneMuted"
        @solo-lane="onTimelineLaneSoloed"
      />
    </section>

    <aside
      v-if="hasDrawer"
      ref="drawerElement"
      class="strudel-editor__drawer"
      :class="{ 'strudel-editor__drawer--dragging': isSheetDragging }"
      :style="sheetStyle"
      :aria-label="drawerTitle || 'Console'"
    >
      <button
        type="button"
        class="strudel-editor__sheet-grabber"
        :aria-label="
          sheetSnap === 'full' ? 'Make the panel half height' : 'Make the panel full height'
        "
        @pointerdown="onGrabberDown"
        @pointermove="onGrabberMove"
        @pointerup="onGrabberUp"
        @pointercancel="onGrabberCancel"
        @click="$event.detail === 0 && toggleSheetSnap()"
      >
        <span class="strudel-editor__sheet-grip" aria-hidden="true" />
      </button>
      <div
        class="strudel-editor__drawer-handle"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panel"
        tabindex="0"
        @keydown="onDrawerHandleKey"
        @pointerdown.prevent="onDrawerHandleDrag"
      />
      <template v-if="activeTab !== null">
        <header class="strudel-editor__drawer-header">
          <h2 class="strudel-editor__drawer-title">{{ drawerTitle }}</h2>
          <IconButton
            v-if="activeTab === 'console'"
            size="sm"
            variant="ghost"
            title="Dock console"
            aria-label="Dock console"
            @click="dockConsole"
          >
            <PanelBottomClose aria-hidden="true" />
          </IconButton>
          <IconButton
            size="sm"
            variant="ghost"
            title="Close"
            aria-label="Close"
            @click="setActiveTab(null)"
          >
            <X aria-hidden="true" />
          </IconButton>
        </header>
        <nav
          v-if="activeTab === 'songs'"
          class="strudel-editor__drawer-tabs"
          aria-label="Songs sections"
        >
          <IconButton
            v-for="panel in importPanels"
            :key="panel.id"
            size="md"
            variant="ghost"
            :active="importPanel === panel.id"
            :title="panel.label"
            :aria-label="panel.label"
            :aria-pressed="importPanel === panel.id"
            @click="importPanel = panel.id"
          >
            <component :is="panel.icon" aria-hidden="true" />
          </IconButton>
        </nav>
        <div class="strudel-editor__drawer-content">
          <OutlineTab
            v-if="activeTab === 'outline'"
            :blocks="codeBlocks"
            @jump="jumpToBlock"
            @toggle-mute="muteBlock"
          />
          <HintsTab
            v-else-if="activeTab === 'hints'"
            :music-styles="musicStyles"
            :picked-style-id="pickedStyleId"
            :detection="styleDetection"
            :hints="hints"
            @pick="pickStyle"
            @apply="onHintApplied"
          />
          <template v-else-if="activeTab === 'songs'">
            <PatternLibrary
              v-if="importPanel !== 'import'"
              :key="importPanel"
              :saved-patterns="savedPatterns"
              :songs="electroTunes"
              :current-code="patternCode"
              :queue="queuedPatterns"
              :queue-position="queuePosition"
              @queue="queuePattern"
              @unqueue="removeQueuedPattern"
              @play-queued="onQueuedPicked"
              @select="onPatternSelected"
              @delete="onDeleteSavedPattern"
            />
            <ImportTab
              v-else
              :status="transcriptionStatus"
              :progress="transcriptionProgress"
              :transcriptions="importedTranscriptions"
              :code="transcribedCode"
              :warnings="transcriptionWarnings"
              :error-message="transcriptionError"
              v-model:add-visualizer="addVisualizer"
              @files="onFilesChosen"
              @load="loadTranscription"
              @add="addTranscription"
              @remove="removeTranscription"
            />
          </template>
          <InstrumentsTab v-else-if="activeTab === 'synth'" />
          <ComposeTab
            v-else-if="activeTab === 'compose'"
            :code="patternCode"
            :editor-error="diagnosticErrorText"
            :check-code="checkCode"
            :fix-request-id="fixRequestId"
            @fix-started="fixRequestId = 0"
            @apply="(code) => proposeChange('Edit from Compose', code)"
          />
          <MidiTab v-else-if="activeTab === 'midi'" @code="updatePatternCode" />
          <BassTab
            v-else-if="activeTab === 'instrument'"
            :advanced="isAdvancedBass"
            :demo="isDemoInput"
            :instrument="addressedInstrument"
            @update:instrument="onInstrumentPicked"
            :voice-groups="voiceGroups"
          />
          <ConsoleTab
            v-else-if="activeTab === 'console'"
            :log-entries="logEntries"
            @clear="clearLogEntries"
          />
          <SetsTab
            v-else-if="activeTab === 'sets'"
            @add-node="onFlowAddNode"
            @add-rack="onFlowAddRack"
          />
          <FlowTab
            v-else-if="activeTab === 'flow'"
            @add-node="onFlowAddNode"
            @reset="onFlowReset"
          />
          <SettingsTab
            v-else
            :code-font-offset="codeFontOffset"
            :is-code-wrapping="isCodeWrapping"
            :is-highlighting-steps="isHighlightingSteps"
            :is-reviewing-edits="isReviewingEdits"
            @change-font="changeCodeFont"
            @toggle-wrap="toggleCodeWrap"
            @toggle-step-highlight="toggleStepHighlight"
            @toggle-review-edits="toggleReviewingEdits"
          />
        </div>
        <ExportTab
          v-if="activeTab === 'songs'"
          v-model:advanced-open="isExportOpen"
          class="strudel-editor__export"
          :status="exportStatus"
          :error-message="exportError"
          :repetition-cycles="repetitionCycles"
          :cycles-per-second="cyclesPerSecond"
          @cancel="cancelExport"
          @export="exportPattern"
          @measure-repetition="measureRepetition"
          @save="onSavePattern"
        />
        <p class="strudel-editor__license">
          {{ STRUDEL_LICENSE }}
          <a :href="STRUDEL_ENGINE_URL" target="_blank" rel="noopener noreferrer">codeberg.org</a>
        </p>
        <nav class="strudel-editor__links" aria-label="Project links">
          <a :href="STRUDEL_REPOSITORY_URL" target="_blank" rel="noopener noreferrer">
            <Github aria-hidden="true" />
            GitHub
          </a>
          <a :href="STRUDEL_DOCUMENTATION_URL" target="_blank" rel="noopener noreferrer">
            <BookOpen aria-hidden="true" />
            Docs
          </a>
          <a :href="STRUDEL_OFFICIAL_DOCUMENTATION_URL" target="_blank" rel="noopener noreferrer">
            <BookMarked aria-hidden="true" />
            Strudel
          </a>
        </nav>
      </template>
      <section v-if="isConsoleDocked" class="strudel-editor__console-dock" aria-label="Console">
        <header class="strudel-editor__console-dock-header">
          <h3 class="strudel-editor__console-dock-title">Console</h3>
          <IconButton
            size="sm"
            variant="ghost"
            title="Undock console"
            aria-label="Undock console"
            @click="isConsoleDocked = false"
          >
            <PanelBottomOpen aria-hidden="true" />
          </IconButton>
        </header>
        <ConsoleTab :log-entries="logEntries" @clear="clearLogEntries" />
      </section>
    </aside>
    <StrudelFlowCommandPalette />
    <ReviewChangeDialog
      v-if="pendingChange !== null"
      :change="pendingChange"
      @apply="applyPendingChange"
      @discard="discardPendingChange"
    />
    <ShortcutSheet v-if="isShortcutSheetOpen" @close="isShortcutSheetOpen = false" />
    <ToastStack />
  </div>
</template>

<style scoped>
/*
 * html and body never scroll in this app (src/style.css, for the full-screen 3D views), so
 * the view fills the viewport and each column scrolls on its own.
 */
.strudel-editor {
  box-sizing: border-box;
  height: var(--strudel-editor-height, 100dvh);
  padding-bottom: var(--spacing-4);
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-areas:
    'top top'
    'rail code';
  column-gap: var(--spacing-4);
}

.strudel-editor--drawer-open {
  grid-template-columns:
    max-content minmax(0, 1fr)
    var(--strudel-drawer-width, clamp(18rem, 28vw, 26rem));
  grid-template-areas:
    'top top top'
    'rail code drawer';
}

.strudel-editor__top-bar {
  grid-area: top;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--spacing-3);
  padding: var(--spacing-2) var(--spacing-4);
  border-bottom: var(--spacing-px) solid var(--color-border);
}

.strudel-editor__tempo {
  padding: var(--spacing-1) var(--spacing-3);
  border-radius: var(--radius-full);
  background: var(--color-muted);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.strudel-editor__identity {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-3);
  min-width: 0;
}

.strudel-editor__brand {
  font-weight: 700;
}

.strudel-editor__song {
  overflow: hidden;
  color: var(--color-muted-foreground);
  font-size: var(--font-size-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.strudel-editor__top-bar-end {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-3);
}

.strudel-editor__code {
  grid-area: code;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-height: 0;
  padding: var(--spacing-4) var(--spacing-4) 0 0;
}

.strudel-editor__code-editor {
  flex: 1;
  min-height: 0;
}

.strudel-editor__flow {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}

/*
 * On a phone the editor fills the screen; an open drawer stacks below it, and only then does
 * the editor give up height so the drawer can be scrolled to. The rail becomes a bar at the
 * bottom, within thumb reach, with icons only.
 */
@media (width <= 900px) {
  .strudel-editor {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'top'
      'code'
      'rail';
    column-gap: 0;
  }

  /* The drawer is a sheet over the bottom of the code, so the code keeps its height and the rail stays in reach. */
  .strudel-editor--drawer-open .strudel-editor__drawer {
    z-index: 5;
    grid-area: code;
    align-self: end;
    height: min(var(--strudel-sheet-height, 50dvh), 100%);
    margin: 0;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    background: var(--color-background);
    box-shadow: var(--shadow-lg);
    transition: height 0.2s ease;
  }

  .strudel-editor--drawer-open .strudel-editor__drawer--dragging {
    transition: none;
  }

  .strudel-editor .strudel-editor__sheet-grabber {
    display: flex;
  }

  .strudel-editor__code {
    padding-inline: var(--spacing-4);
  }
}

.strudel-editor__error {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-destructive);
}

.strudel-editor__code-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-3);
}

.strudel-editor__toolbar {
  grid-area: rail;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  min-height: 0;
  padding: var(--spacing-3) var(--spacing-2) var(--spacing-3) var(--spacing-4);
  overflow-y: auto;
  border-right: var(--spacing-px) solid var(--color-border);
}

.strudel-editor__tool {
  justify-content: flex-start;
  gap: var(--spacing-2);
}

.strudel-editor__tool-label {
  font-size: var(--font-size-sm);
}

.strudel-editor__tool {
  position: relative;
}

.strudel-editor__tool-badge {
  min-width: var(--spacing-4);
  margin-left: auto;
  padding: 0 var(--spacing-1);
  border-radius: var(--radius-full);
  background: var(--color-muted);
  color: var(--color-muted-foreground);
  font-size: var(--font-size-xs);
  font-weight: 600;
  line-height: var(--spacing-4);
  text-align: center;
}

.strudel-editor__tool-badge--error {
  background: var(--color-destructive);
  color: var(--color-destructive-foreground);
}

.strudel-editor__mode {
  margin-left: auto;
}

.strudel-editor__tool-group {
  margin: var(--spacing-3) var(--spacing-2) var(--spacing-1);
  color: var(--color-muted-foreground);
  font-size: var(--font-size-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.strudel-editor__tool-group:first-child {
  margin-top: 0;
}

@media (width <= 900px) {
  .strudel-editor__tool-badge {
    position: absolute;
    top: 0;
    right: 0;
    margin: 0;
  }

  .strudel-editor__toolbar {
    flex-direction: row;
    justify-content: space-around;
    padding: var(--spacing-1) var(--spacing-2);
    border-top: var(--spacing-px) solid var(--color-border);
    border-right: 0;
  }

  .strudel-editor__song,
  .strudel-editor__song-switcher,
  .strudel-editor__tool-group,
  .strudel-editor__tool-label,
  .strudel-editor__drawer-handle {
    display: none;
  }

  .strudel-editor__tool {
    flex: 1;
    justify-content: center;
    min-width: 0;
    padding-inline: 0;
  }
}

@media (width <= 480px) {
  .strudel-editor__tool--wide-only {
    display: none;
  }
}

.strudel-editor__sheet-grabber {
  display: none;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: var(--spacing-5);
  padding: 0;
  border: 0;
  background: var(--color-secondary);
  cursor: grab;
  touch-action: none;
}

.strudel-editor__sheet-grip {
  width: var(--spacing-8);
  height: var(--spacing-1);
  border-radius: var(--radius-full);
  background: var(--color-muted-foreground);
  opacity: 0.5;
}

.strudel-editor__drawer-handle {
  position: absolute;
  inset-block: 0;
  left: 0;
  z-index: 1;
  width: var(--spacing-2);
  cursor: col-resize;
  touch-action: none;
}

.strudel-editor__drawer-handle:hover,
.strudel-editor__drawer-handle:focus-visible {
  background: var(--color-border);
}

.strudel-editor__console-dock {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  max-height: 40%;
  overflow-y: auto;
  border-top: var(--spacing-px) solid var(--color-border);
}

.strudel-editor__console-dock-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-2) var(--spacing-3);
}

.strudel-editor__drawer {
  position: relative;
  grid-area: drawer;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  margin: var(--spacing-4) var(--spacing-4) 0 0;
  overflow: hidden;
}

.strudel-editor__drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-2) var(--spacing-3);
  background: var(--color-secondary);
}

.strudel-editor__drawer-tabs {
  display: flex;
  gap: var(--spacing-1);
  padding: var(--spacing-2) var(--spacing-2) 0;
}

.strudel-editor__export {
  flex-shrink: 0;
  box-sizing: border-box;
  max-height: 60%;
  overflow-y: auto;
  border-top: 1px solid var(--color-border);
}

.strudel-editor__drawer-title,
.strudel-editor__console-dock-title {
  margin: 0;
  font-size: var(--font-size-md);
}

.strudel-editor__drawer-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  overflow-y: auto;
}

.strudel-editor__license {
  margin: 0;
  padding: var(--spacing-2) var(--spacing-3);
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-editor__license a {
  color: inherit;
  text-decoration: underline;
}

.strudel-editor__links {
  display: flex;
  gap: var(--spacing-4);
  padding: var(--spacing-2) var(--spacing-3);
  font-size: var(--font-size-sm);
}

.strudel-editor__links a {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  color: var(--color-muted-foreground);
  text-decoration: none;
}

.strudel-editor__links a:hover {
  color: var(--color-foreground);
}

.strudel-editor__links svg {
  width: 1rem;
  height: 1rem;
}
</style>
