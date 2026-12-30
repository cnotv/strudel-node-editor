import { computed, ref, shallowRef, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { appendStrudelFlowBlocks } from '@webgamekit/strudel-flow'
import { readStorage, writeStorage } from '../utils/storage'
import {
  DEFAULT_STRUDEL_EXAMPLE_ID,
  STRUDEL_EXAMPLES,
  STRUDEL_SAVED_CODE_STORAGE_KEY,
  STRUDEL_VOLUME_STORAGE_KEY,
  STRUDEL_TABS
} from './config'
import { ELECTRO_TUNES } from './songs'
import { useCurrentSong } from './currentSong'
import { useSavedPatterns } from './useSavedPatterns'
import { useSongQueue } from './useSongQueue'
import { useStrudelExport } from './useStrudelExport'
import { useStrudelLog } from './useStrudelLog'
import { useStrudelPatternLoad } from './useStrudelPatternLoad'
import type {
  StrudelCurrentSong,
  StrudelEditorHandle,
  StrudelEditorStatus,
  StrudelExample,
  StrudelExportOptions,
  StrudelExportStatus,
  StrudelLogEntry,
  StrudelPlayback,
  StrudelPlaybackHooks,
  StrudelPlaybackLoader,
  StrudelTabId,
  StrudelTranscriptionState,
  TranscriptionRunner
} from './types'
import {
  loadDefaultStrudelPlayback,
  prepareInstrumentsForCode,
  readHapSourceOffsets
} from './strudelPlayback'
import { runTranscription } from './transcription/runTranscription'
import { useStrudelTranscription } from './transcription/useStrudelTranscription'
import { readStoredVolume } from './storedVolume'
import { useStrudelTimeline } from './timeline/useStrudelTimeline'

/**
 * Example with the given id.
 * @param exampleList - examples to search
 * @param exampleId - id to find
 * @returns the matching example, or undefined
 */
export const findStrudelExample = (
  exampleList: StrudelExample[],
  exampleId: string
): StrudelExample | undefined => exampleList.find((example) => example.id === exampleId)

/**
 * The example to open with: the requested one, or the first when it does not exist.
 * @param exampleList - examples to choose from
 * @param defaultExampleId - id of the preferred example
 * @returns the example to show first, or undefined for an empty list
 */
export const resolveDefaultStrudelExample = (
  exampleList: StrudelExample[],
  defaultExampleId: string
): StrudelExample | undefined => findStrudelExample(exampleList, defaultExampleId) ?? exampleList[0]

type StrudelEditorOptions = {
  /** Told the id of each queued pattern as it takes over. */
  onQueueAdvance?: (patternId: string) => void
  /** Asked on every frame; false leaves the code unboxed while the song plays. */
  isStepHighlightOn?: () => boolean
  initialExamples?: StrudelExample[]
  initialExampleId?: string
  playbackLoader?: StrudelPlaybackLoader
  transcriptionRunner?: TranscriptionRunner
}

type StrudelEditorState = StrudelTranscriptionState & {
  selectedExampleId: Ref<string>
  /** The loaded song and whether its code was changed, or null when none is listed. */
  currentSong: ComputedRef<StrudelCurrentSong | null>
  patternCode: Ref<string>
  editorStatus: Ref<StrudelEditorStatus>
  /** True from Play until the pattern sounds, while the engine and the instrument presets load. */
  isLoading: Ref<boolean>
  /** How loud the live output is, from 0 to 1; silent until the player raises it. */
  volume: Ref<number>
  /** True while a pattern plays and the code on screen has changed since it started. */
  hasUnplayedChanges: ComputedRef<boolean>
  /** The code last evaluated, which the source offsets of the playing notes refer to. */
  playingCode: Ref<string>
  /** Where in `playingCode` each sounding note comes from, one list per note, empty while stopped. */
  playingSourceOffsets: Ref<number[][]>
  errorMessage: Ref<string>
  examples: StrudelExample[]
  electroTunes: StrudelExample[]
  logEntries: Ref<StrudelLogEntry[]>
  appendLog: (message: string, level?: StrudelLogEntry['level']) => void
  /** The tab open in the drawer, or null while it is closed. */
  activeTab: Ref<StrudelTabId | null>
  isExportOpen: Ref<boolean>
  tabList: { id: StrudelTabId; label: string }[]
  selectExample: (exampleId: string) => void
  selectElectroTune: (tuneId: string) => void
  /** Loads the example or tune with this id; false when neither has it. */
  selectPattern: (patternId: string) => boolean
  /** The playlist, in the order it plays. */
  queuedPatterns: Ref<StrudelExample[]>
  /** The entry playing or last played, or -1 before the queue starts. */
  queuePosition: Ref<number>
  queuePattern: (patternId: string) => void
  removeQueuedPattern: (queueIndex: number) => void
  playQueuedPattern: (queueIndex: number) => Promise<void>
  /** Plays the next or previous song in the queue. */
  skipSong: (step: -1 | 1) => Promise<void>
  /** The patterns saved under a name, newest first, as the patterns tab lists them. */
  savedPatterns: ComputedRef<StrudelExample[]>
  /** Saves the code on screen under a name, replacing a save with the same id. */
  savePattern: (name: string) => void
  deleteSavedPattern: (savedPatternId: string) => void
  updatePatternCode: (nextCode: string) => void
  playPattern: () => Promise<void>
  /** Plays what was just loaded, once whatever it replaced has stopped. */
  playLoadedPattern: () => Promise<void>
  stopPattern: () => Promise<void>
  exportStatus: Ref<StrudelExportStatus>
  exportError: Ref<string>
  /** Renders the code on screen offline and downloads it as a WAV or MIDI file. */
  exportPattern: (exportOptions: StrudelExportOptions) => Promise<void>
  cancelExport: () => void
  /** Cycles in one repetition of the code, once measured for the export tab. */
  repetitionCycles: Ref<number | null>
  measureRepetition: () => Promise<void>
  /** Runs code silently over its first cycles; resolves to what is wrong with it, or empty. */
  checkCode: (code: string) => Promise<string>
  setActiveTab: (tabId: StrudelTabId | null) => void
  clearLogEntries: () => void
  attachEditor: (editorHandle: StrudelEditorHandle | null) => void
}

const loadCachedPlayback = async (
  playbackReference: Ref<StrudelPlayback | null>,
  playbackLoader: StrudelPlaybackLoader,
  playbackHooks: StrudelPlaybackHooks
): Promise<StrudelPlayback> => {
  if (playbackReference.value !== null) {
    return playbackReference.value
  }
  const playback = await playbackLoader(playbackHooks)
  playbackReference.value = playback
  return playback
}

// Playback outlives any one editor instance, so it reaches the editor through this ref.
const createPlaybackHooks = (
  editorHandle: Ref<StrudelEditorHandle | null>,
  playingSourceOffsets: Ref<number[][]>,
  editorOptions?: StrudelEditorOptions
): StrudelPlaybackHooks => {
  const isStepHighlightOn = editorOptions?.isStepHighlightOn ?? (() => true)
  let hasHighlights = false
  return {
    onEvaluated: (meta) => editorHandle.value?.applyEvaluation(meta),
    onFrame: (activeHaps, time) => {
      // Clearing every frame would repaint the code at 60 Hz, so only the switch-off clears.
      if (isStepHighlightOn()) {
        editorHandle.value?.highlight(activeHaps, time)
      } else if (hasHighlights) {
        editorHandle.value?.clearHighlights()
      }
      hasHighlights = isStepHighlightOn()
      const offsets = readHapSourceOffsets(activeHaps)
      // Frames come every animation tick; a new array each time would re-render the flow at 60 Hz.
      const joinOffsets = (lists: number[][]): string => lists.map((list) => list.join()).join(';')
      if (joinOffsets(offsets) !== joinOffsets(playingSourceOffsets.value)) {
        playingSourceOffsets.value = offsets
      }
    },
    onStopped: () => {
      playingSourceOffsets.value = []
      editorHandle.value?.clearHighlights()
      editorHandle.value?.clearVisuals()
    },
    getDrawContext: () => editorHandle.value?.getDrawContext() ?? null
  }
}

const resolveStartingExamples = (editorOptions?: StrudelEditorOptions) => {
  const exampleList = editorOptions?.initialExamples ?? STRUDEL_EXAMPLES
  const defaultExample =
    // The shipped default is a song, so the tunes are searched too; a caller's own list is not.
    resolveDefaultStrudelExample(
      editorOptions?.initialExamples ? exampleList : [...exampleList, ...ELECTRO_TUNES],
      editorOptions?.initialExampleId ?? DEFAULT_STRUDEL_EXAMPLE_ID
    ) ?? exampleList[0]
  return { exampleList, defaultExample }
}

// The code from the last visit, so a refresh or a closed tab loses nothing.
const usePersistedPatternCode = (fallbackCode: string): Ref<string> => {
  const patternCode = ref(readStorage(STRUDEL_SAVED_CODE_STORAGE_KEY) ?? fallbackCode)
  watch(patternCode, (code) => writeStorage(STRUDEL_SAVED_CODE_STORAGE_KEY, code))
  return patternCode
}

const setterFor =
  <Value>(target: Ref<Value>) =>
  (nextValue: Value): void => {
    target.value = nextValue
  }

const withLoadingFlag =
  (isLoading: Ref<boolean>, work: () => Promise<void>): (() => Promise<void>) =>
  async () => {
    isLoading.value = true
    try {
      await work()
    } finally {
      isLoading.value = false
    }
  }

const prepareInstrumentsOrLog = (
  code: string,
  appendLog: (message: string, level: 'error') => void
): Promise<void> =>
  prepareInstrumentsForCode(code).catch((error: unknown) =>
    appendLog(error instanceof Error ? error.message : String(error), 'error')
  )

type PatternSelectionOptions = {
  exampleList: StrudelExample[]
  savedPatterns: Ref<StrudelExample[]>
  loadListedPattern: (pattern: StrudelExample | undefined) => boolean
  appendLog: (message: string) => void
}

const createPatternSelection = ({
  exampleList,
  savedPatterns,
  loadListedPattern,
  appendLog
}: PatternSelectionOptions) => {
  const selectExample = (exampleId: string): void => {
    loadListedPattern(findStrudelExample(exampleList, exampleId))
  }

  const selectElectroTune = (tuneId: string): void => {
    const matchedTune = ELECTRO_TUNES.find((tune) => tune.id === tuneId)
    if (loadListedPattern(matchedTune)) {
      appendLog(`Loaded electro tune: ${matchedTune?.label}`)
    }
  }

  const findListedPattern = (patternId: string): StrudelExample | undefined =>
    ELECTRO_TUNES.find((tune) => tune.id === patternId) ??
    findStrudelExample(exampleList, patternId) ??
    savedPatterns.value.find((savedPattern) => savedPattern.id === patternId)

  const selectPattern = (patternId: string): boolean => {
    if (ELECTRO_TUNES.some((tune) => tune.id === patternId)) {
      selectElectroTune(patternId)
      return true
    }
    return loadListedPattern(findListedPattern(patternId))
  }

  return { selectExample, selectElectroTune, selectPattern, findListedPattern }
}

/**
 * Editor state: the selected example, the code, playback, the console log, the active tab
 * and audio transcription.
 * @param editorOptions - examples, playback loader and transcription runner, for tests
 * @returns reactive editor state and its actions
 */
export const useStrudelEditor = (
  editorOptions?: StrudelEditorOptions
): StrudelEditorState & ReturnType<typeof useStrudelTimeline> => {
  const { exampleList, defaultExample } = resolveStartingExamples(editorOptions)
  const playbackLoader = editorOptions?.playbackLoader ?? loadDefaultStrudelPlayback

  const selectedExampleId = ref(defaultExample?.id ?? '')
  const patternCode = usePersistedPatternCode(defaultExample?.code ?? '')
  const editorStatus = ref<StrudelEditorStatus>('idle')
  const isLoading = ref(false)
  const volume = ref(readStoredVolume())
  watch(volume, (level) => writeStorage(STRUDEL_VOLUME_STORAGE_KEY, String(level)))
  const errorMessage = ref('')
  const playbackReference = ref<StrudelPlayback | null>(null)
  const activeTab = ref<StrudelTabId | null>(null)
  const { logEntries, appendLog, clearLogEntries } = useStrudelLog()
  watch(patternCode, (code) => void prepareInstrumentsOrLog(code, appendLog), { immediate: true })
  const playingCode = ref('')
  const playingSourceOffsets = ref<number[][]>([])
  const hasUnplayedChanges = computed(
    () => editorStatus.value === 'playing' && patternCode.value !== playingCode.value
  )
  const editorHandle = shallowRef<StrudelEditorHandle | null>(null)

  const playbackHooks = createPlaybackHooks(editorHandle, playingSourceOffsets, editorOptions)

  watch(volume, (level) => playbackReference.value?.setVolume(level))

  const timeline = useStrudelTimeline({
    editorStatus,
    getPlayback: () => playbackReference.value,
    onSongEnd: () => void songQueue.endSong(),
    hasNextSong: () => songQueue.hasNextSong()
  })

  const reportError = (message: string): void => {
    editorStatus.value = 'error'
    errorMessage.value = message
    appendLog(message, 'error')
  }

  const playPattern = withLoadingFlag(isLoading, async (): Promise<void> => {
    errorMessage.value = ''
    appendLog('Playing pattern...')
    const evaluatedCode = patternCode.value
    try {
      const playback = await loadCachedPlayback(playbackReference, playbackLoader, playbackHooks)
      playback.setVolume(volume.value)
      timeline.applyStartCycle()
      const evaluationResult = await playback.evaluateCode(evaluatedCode)
      if (evaluationResult.success) {
        playingCode.value = evaluatedCode
        timeline.measurePlayedPattern()
        editorStatus.value = 'playing'
        appendLog('Pattern playing')
      } else {
        // The engine keeps the previous pattern going when new code fails, which would leave
        // sound playing under a Play button; only the code on screen should ever play.
        await playback.stopPlayback()
        reportError(evaluationResult.errorMessage ?? 'Pattern failed to evaluate')
      }
    } catch (error) {
      reportError(error instanceof Error ? error.message : 'Pattern failed to evaluate')
    }
  })

  const stopPattern = async (): Promise<void> => {
    try {
      await playbackReference.value?.stopPlayback()
    } catch (error) {
      reportError(error instanceof Error ? error.message : 'Pattern failed to stop')
      return
    }
    editorStatus.value = 'idle'
    appendLog('Stopped')
  }

  const strudelExport = useStrudelExport({
    loadPlayback: () => loadCachedPlayback(playbackReference, playbackLoader, playbackHooks),
    patternCode,
    editorStatus,
    appendLog,
    activeTab
  })

  const { loadPatternCode, playLoadedPattern, loadListedPattern } = useStrudelPatternLoad({
    patternCode,
    editorStatus,
    errorMessage,
    selectedExampleId,
    stopPattern,
    playPattern,
    rewindTimeline: () => timeline.seekToCycle(0)
  })

  const { savedPatterns, savePattern, deleteSavedPattern } = useSavedPatterns(
    () => patternCode.value
  )

  const { selectExample, selectElectroTune, selectPattern, findListedPattern } =
    createPatternSelection({ exampleList, savedPatterns, loadListedPattern, appendLog })
  const songQueue = useSongQueue({
    findPattern: findListedPattern,
    isLooping: () => timeline.loopEnabled.value,
    stopPattern,
    loadListedPattern,
    playPattern,
    onAdvance: editorOptions?.onQueueAdvance
  })

  const updatePatternCode = setterFor(patternCode)

  const transcription = useStrudelTranscription({
    runner: editorOptions?.transcriptionRunner ?? runTranscription,
    applyCode: (transcribedCode) => {
      loadPatternCode(transcribedCode)
      void playLoadedPattern()
    },
    appendCode: (blocks) => updatePatternCode(appendStrudelFlowBlocks(patternCode.value, blocks)),
    appendLog
  })

  const setActiveTab = setterFor(activeTab)

  const attachEditor = setterFor(editorHandle)

  return {
    selectedExampleId,
    currentSong: useCurrentSong(selectedExampleId, patternCode, findListedPattern),
    patternCode,
    editorStatus,
    isLoading,
    volume,
    hasUnplayedChanges,
    playingCode,
    playingSourceOffsets,
    errorMessage,
    examples: exampleList,
    electroTunes: ELECTRO_TUNES,
    logEntries,
    activeTab,
    tabList: STRUDEL_TABS,
    selectExample,
    selectElectroTune,
    selectPattern,
    queuedPatterns: songQueue.queuedPatterns,
    queuePosition: songQueue.queuePosition,
    queuePattern: songQueue.queuePattern,
    removeQueuedPattern: songQueue.removeQueuedPattern,
    skipSong: songQueue.skipSong,
    playQueuedPattern: songQueue.playAt,
    savedPatterns,
    savePattern,
    deleteSavedPattern,
    updatePatternCode,
    playPattern,
    playLoadedPattern,
    loadPatternCode,
    stopPattern,
    ...strudelExport,
    setActiveTab,
    appendLog,
    clearLogEntries,
    attachEditor,
    ...transcription,
    ...timeline
  }
}
