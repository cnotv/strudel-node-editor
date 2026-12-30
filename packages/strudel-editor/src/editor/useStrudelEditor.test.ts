import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import {
  DEFAULT_STRUDEL_EXAMPLE_ID,
  STRUDEL_EXPORT_MEASURE_DELAY_MS,
  STRUDEL_MAX_SONG_CYCLES,
  STRUDEL_SAVED_CODE_STORAGE_KEY,
  STRUDEL_SAVED_PATTERNS_STORAGE_KEY,
  STRUDEL_EXAMPLES,
  STRUDEL_TABS
} from './config'
import { ELECTRO_TUNES } from './songs'
import type {
  StrudelEditorHandle,
  StrudelExample,
  StrudelPlayback,
  StrudelPlaybackHooks
} from './types'
import { loadDefaultStrudelPlayback } from './strudelPlayback'
import { readScheduledHaps } from './strudelOfflineRender'
import { useInstruments } from './instruments/useInstruments'
import {
  findStrudelExample,
  resolveDefaultStrudelExample,
  useStrudelEditor
} from './useStrudelEditor'

const {
  mockReplFactory,
  mockScopeInitializer,
  mockAudioInitializer,
  mockLoadSoundLibrary,
  mockContextGetter,
  mockContextSetter,
  mockResumeFunction,
  mockScheduleHandler,
  mockCodeTranspiler,
  mockEvaluateFunction,
  mockStopFunction,
  mockDrawer,
  mockDrawerConstructor,
  mockCleanupDraw,
  mockSlider,
  mockSliderWithId,
  mockOfflineRender,
  mockWavDownload
} = vi.hoisted(() => {
  const drawer = {
    start: vi.fn(),
    stop: vi.fn(),
    setDrawTime: vi.fn(),
    invalidate: vi.fn()
  }
  // The loader calls `new Drawer(...)`, and an arrow function cannot be constructed.
  function createDrawer() {
    return drawer
  }
  return {
    mockDrawer: drawer,
    mockDrawerConstructor: vi.fn(createDrawer),
    mockCleanupDraw: vi.fn(),
    mockSlider: vi.fn(),
    mockSliderWithId: vi.fn(),
    mockReplFactory: vi.fn(),
    mockScopeInitializer: vi.fn(),
    mockAudioInitializer: vi.fn(),
    mockLoadSoundLibrary: vi.fn(),
    mockContextGetter: vi.fn(),
    mockContextSetter: vi.fn(),
    mockResumeFunction: vi.fn(),
    mockScheduleHandler: vi.fn(),
    mockCodeTranspiler: vi.fn(),
    mockEvaluateFunction: vi.fn(),
    mockStopFunction: vi.fn(),
    mockOfflineRender: vi.fn(),
    mockWavDownload: vi.fn()
  }
})

vi.mock('@strudel/core', () => ({
  repl: mockReplFactory,
  evalScope: mockScopeInitializer
}))
vi.mock('@strudel/mini', () => ({}))
vi.mock('@strudel/webaudio', () => ({
  getSuperdoughAudioController: vi.fn(),
  initAudio: mockAudioInitializer,
  getAudioContext: mockContextGetter,
  setAudioContext: mockContextSetter,
  webaudioOutput: mockScheduleHandler
}))
vi.mock('./strudelSoundLibrary', () => ({
  loadStrudelSoundLibrary: mockLoadSoundLibrary
}))
vi.mock('@strudel/tonal', () => ({}))
vi.mock('@strudel/midi/midi.mjs', () => ({}))
vi.mock('./strudelOfflineRender', () => ({
  renderStrudelPatternToWav: mockOfflineRender,
  downloadExportFile: mockWavDownload,
  readScheduledHaps: vi.fn(() => [
    { value: { note: 'c3', s: 'sawtooth' }, beginCycle: 1, durationCycles: 1 }
  ])
}))
vi.mock('@strudel/transpiler', () => ({
  transpiler: mockCodeTranspiler
}))
vi.mock('@strudel/draw', () => ({
  Drawer: mockDrawerConstructor,
  cleanupDraw: mockCleanupDraw
}))
vi.mock('@strudel/codemirror', () => ({
  slider: mockSlider,
  sliderWithID: mockSliderWithId
}))

type GestureAudioContext = {
  resume: ReturnType<typeof vi.fn>
  createBuffer: ReturnType<typeof vi.fn>
  createBufferSource: ReturnType<typeof vi.fn>
  destination: object
}

// jsdom has no Web Audio, so the context the loader creates in the tap is a recording stand-in.
const createAudioContextStub = (createdContexts: GestureAudioContext[]) =>
  function AudioContextStub(this: GestureAudioContext) {
    this.resume = vi.fn(async () => undefined)
    this.createBuffer = vi.fn(() => ({}))
    this.createBufferSource = vi.fn(() => ({ connect: vi.fn(), start: vi.fn() }))
    this.destination = {}
    createdContexts.push(this)
  }

const buildPlaybackHooks = (): StrudelPlaybackHooks => ({
  onEvaluated: vi.fn(),
  onFrame: vi.fn(),
  onStopped: vi.fn(),
  getDrawContext: vi.fn(() => null)
})

const readReplOptions = (): Record<string, unknown> => {
  const replOptions: unknown = mockReplFactory.mock.calls[0]?.[0]
  return typeof replOptions === 'object' && replOptions !== null
    ? Object.fromEntries(Object.entries(replOptions))
    : {}
}

const callReplOption = (optionName: string, ...callArguments: unknown[]): void => {
  const option = readReplOptions()[optionName]
  if (typeof option === 'function') {
    option(...callArguments)
  }
}

const buildExampleList = (): StrudelExample[] => [
  { id: 'first-beat', label: 'First beat', code: 's("bd sd")' },
  { id: 'four-floor', label: 'Four floor', code: 's("bd*4")' }
]

const buildSuccessfulPlayback = (): StrudelPlayback => ({
  evaluateCode: vi.fn(async () => ({ success: true })),
  stopPlayback: vi.fn(async () => {}),
  renderToWav: vi.fn(async () => ({ success: true })),
  renderToWavBytes: vi.fn(async () => ({ success: true })),
  renderToMidi: vi.fn(async () => ({ success: true })),
  measureRepetition: vi.fn(async () => 1),
  readPosition: vi.fn(() => ({ cycle: 0, cyclesPerSecond: 0.5 })),
  seekToCycle: vi.fn(),
  measureLoop: vi.fn(() => 1),
  measureLanes: vi.fn(() => []),
  setVolume: vi.fn()
})

describe('findStrudelExample', () => {
  it('returns the matching example', () => {
    // Arrange
    const exampleList = buildExampleList()

    // Act
    const matchedExample = findStrudelExample(exampleList, 'four-floor')

    // Assert
    expect(matchedExample?.code).toBe('s("bd*4")')
  })

  it('returns undefined for an unknown id', () => {
    // Arrange
    const exampleList = buildExampleList()

    // Act
    const matchedExample = findStrudelExample(exampleList, 'missing-pattern')

    // Assert
    expect(matchedExample).toBeUndefined()
  })
})

describe('resolveDefaultStrudelExample', () => {
  it('resolves the configured default', () => {
    // Arrange
    const exampleList = buildExampleList()

    // Act
    const defaultExample = resolveDefaultStrudelExample(exampleList, 'four-floor')

    // Assert
    expect(defaultExample?.id).toBe('four-floor')
  })

  it('falls back to the first example when the default is gone', () => {
    // Arrange
    const exampleList = buildExampleList()

    // Act
    const defaultExample = resolveDefaultStrudelExample(exampleList, 'missing-pattern')

    // Assert
    expect(defaultExample?.id).toBe('first-beat')
  })

  it('resolves the shipped default from the shipped examples', () => {
    // Arrange
    const exampleId = DEFAULT_STRUDEL_EXAMPLE_ID

    // Act
    const defaultExample = resolveDefaultStrudelExample(
      [...STRUDEL_EXAMPLES, ...ELECTRO_TUNES],
      exampleId
    )

    // Assert
    expect(defaultExample?.id).toBe(exampleId)
  })
})

describe('loadDefaultStrudelPlayback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockEvaluateFunction.mockResolvedValue(undefined)
    mockContextGetter.mockReturnValue({ currentTime: 0, resume: mockResumeFunction })
    mockReplFactory.mockResolvedValue({
      evaluate: mockEvaluateFunction,
      stop: mockStopFunction
    })
  })

  it('renders the evaluated pattern offline at its tempo and downloads the file', async () => {
    // Arrange
    const pattern = { kind: 'pattern' }
    const wavFile = new ArrayBuffer(8)
    mockOfflineRender.mockResolvedValue(wavFile)
    mockEvaluateFunction.mockResolvedValue(pattern)
    mockReplFactory.mockResolvedValue({
      evaluate: mockEvaluateFunction,
      stop: mockStopFunction,
      scheduler: { cps: 0.75 }
    })
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())
    const exportOptions = {
      format: 'wav' as const,
      startCycle: 1,
      endCycle: 3,
      sampleRate: 44100,
      fileName: 'loop'
    }

    // Act
    const result = await playback.renderToWav('s("bd")', exportOptions)

    // Assert
    expect(result).toEqual({ success: true })
    expect(mockStopFunction).toHaveBeenCalled()
    expect(mockEvaluateFunction).toHaveBeenCalledWith('s("bd")', false)
    expect(mockOfflineRender).toHaveBeenCalledWith(
      expect.objectContaining({ initAudio: mockAudioInitializer }),
      pattern,
      0.75,
      exportOptions
    )
    expect(mockWavDownload).toHaveBeenCalledWith(wavFile, 'loop', 'wav')
  })

  it('downloads the notes of the exported cycles as a MIDI file', async () => {
    // Arrange
    mockEvaluateFunction.mockResolvedValue({})
    mockReplFactory.mockResolvedValue({
      evaluate: mockEvaluateFunction,
      stop: mockStopFunction,
      scheduler: { cps: 0.5 }
    })
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())
    const exportOptions = {
      format: 'midi' as const,
      startCycle: 1,
      endCycle: 2,
      sampleRate: 48000,
      fileName: 'riff'
    }

    // Act
    const result = await playback.renderToMidi('note("c3")', exportOptions)

    // Assert
    expect(result).toEqual({ success: true })
    expect(mockEvaluateFunction).toHaveBeenCalledWith('note("c3")', false)
    expect(mockWavDownload).toHaveBeenCalledWith(expect.any(Uint8Array), 'riff', 'midi')
  })

  it('hands the scheduler output to the pinned core under defaultOutput', async () => {
    // Arrange
    const playbackLoader = loadDefaultStrudelPlayback

    // Act
    await playbackLoader(buildPlaybackHooks())
    const replOptions = mockReplFactory.mock.calls[0]?.[0] as Record<string, unknown>

    // Assert
    const output = replOptions.defaultOutput as (hap: unknown) => void
    output({ value: { s: 'bd' } })
    expect(mockScheduleHandler).toHaveBeenCalledWith({ value: { s: 'bd' } })
    expect(replOptions).not.toHaveProperty('onSchedule')
  })

  it('starts the next query at the picked cycle and reads where the scheduler is', async () => {
    // Arrange
    const scheduler = {
      cps: 0.75,
      lastEnd: 0,
      lastBegin: 0,
      num_ticks_since_cps_change: 5,
      now: vi.fn(() => 6.5)
    }
    mockReplFactory.mockResolvedValue({
      evaluate: mockEvaluateFunction,
      stop: mockStopFunction,
      scheduler
    })
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())

    // Act
    playback.seekToCycle(3)
    const position = playback.readPosition()

    // Assert
    expect(scheduler).toMatchObject({ lastEnd: 3, lastBegin: 3, num_ticks_since_cps_change: 0 })
    expect(position).toEqual({ cycle: 6.5, cyclesPerSecond: 0.75 })
  })

  it('measures the loop of the pattern the last evaluation played', async () => {
    // Arrange
    const playedPattern = { kind: 'pattern' }
    vi.mocked(readScheduledHaps).mockReturnValueOnce(
      Array.from({ length: STRUDEL_MAX_SONG_CYCLES * 2 }, (_, bar) => ({
        value: { s: 'bd' },
        beginCycle: bar,
        durationCycles: 1
      }))
    )
    mockReplFactory.mockResolvedValue({
      evaluate: mockEvaluateFunction,
      stop: mockStopFunction,
      scheduler: { cps: 0.5 }
    })
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())
    await playback.evaluateCode('s("bd")')
    callReplOption('afterEval', { pattern: playedPattern })

    // Act
    const loopBars = playback.measureLoop()

    // Assert
    expect(vi.mocked(readScheduledHaps)).toHaveBeenCalledWith(
      playedPattern,
      expect.objectContaining({ startCycle: 0, endCycle: STRUDEL_MAX_SONG_CYCLES * 2 }),
      0.5
    )
    expect(loopBars).toBe(1)
  })

  it('initializes and resumes audio inside the play gesture', async () => {
    // Arrange
    const playbackLoader = loadDefaultStrudelPlayback

    // Act
    await playbackLoader(buildPlaybackHooks())

    // Assert
    expect(mockAudioInitializer).toHaveBeenCalledTimes(1)
    expect(mockResumeFunction).toHaveBeenCalledTimes(1)
  })

  it('creates and resumes the audio context in the tap itself, before the engine downloads', async () => {
    // Arrange: iOS only lets audio start inside the tap, which is over once the loader awaits.
    const gestureContexts: GestureAudioContext[] = []
    vi.stubGlobal('AudioContext', createAudioContextStub(gestureContexts))

    try {
      // Act
      const loading = loadDefaultStrudelPlayback(buildPlaybackHooks())
      const resumedBeforeFirstAwait = gestureContexts.map(
        (context) => context.resume.mock.calls.length
      )
      await loading

      // Assert
      expect(resumedBeforeFirstAwait).toEqual([1])
      expect(mockContextSetter).toHaveBeenCalledWith(gestureContexts[0])
      expect(mockContextSetter.mock.invocationCallOrder[0]).toBeLessThan(
        mockAudioInitializer.mock.invocationCallOrder[0] ?? 0
      )
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('keeps one audio context for the page, unlocking it again on a later load', async () => {
    // Arrange: browsers cap how many contexts can be open, so a new one per visit would go silent.
    const gestureContexts: GestureAudioContext[] = []
    vi.stubGlobal('AudioContext', createAudioContextStub(gestureContexts))

    try {
      // Act
      await loadDefaultStrudelPlayback(buildPlaybackHooks())
      await loadDefaultStrudelPlayback(buildPlaybackHooks())

      // Assert
      const [firstContext, secondContext] = mockContextSetter.mock.calls.map(([context]) => context)
      expect(secondContext).toBe(firstContext)
      expect(gestureContexts.length).toBeLessThanOrEqual(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('asks iOS to play through the silent switch', async () => {
    // Arrange
    const audioSession = { type: 'auto' }
    Object.defineProperty(navigator, 'audioSession', { value: audioSession, configurable: true })
    vi.stubGlobal('AudioContext', createAudioContextStub([]))

    try {
      // Act
      await loadDefaultStrudelPlayback(buildPlaybackHooks())

      // Assert
      expect(audioSession.type).toBe('playback')
    } finally {
      Reflect.deleteProperty(navigator, 'audioSession')
      vi.unstubAllGlobals()
    }
  })

  it('resumes the audio context on every evaluation, in case iOS suspended it', async () => {
    // Arrange
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())
    mockResumeFunction.mockClear()

    // Act
    await playback.evaluateCode('s("bd sd")')

    // Assert
    expect(mockResumeFunction).toHaveBeenCalledTimes(1)
    expect(mockResumeFunction.mock.invocationCallOrder[0]).toBeLessThan(
      mockEvaluateFunction.mock.invocationCallOrder[0] ?? 0
    )
  })

  it('reads pattern time from the audio context clock', async () => {
    // Arrange
    mockContextGetter.mockReturnValue({ currentTime: 1.5, resume: mockResumeFunction })

    // Act
    await loadDefaultStrudelPlayback(buildPlaybackHooks())
    const replOptions = mockReplFactory.mock.calls[0]?.[0] as Record<string, unknown>
    const getTime = replOptions.getTime as () => number

    // Assert
    expect(getTime()).toBe(1.5)
  })

  it('evaluates code through the repl instance', async () => {
    // Arrange
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())

    // Act
    const evaluationResult = await playback.evaluateCode('s("bd sd")')

    // Assert
    expect(mockEvaluateFunction).toHaveBeenCalledWith('s("bd sd")')
    expect(evaluationResult).toEqual({ success: true })
  })

  it('loads the sound library before anything can evaluate', async () => {
    // Arrange
    const playbackLoader = loadDefaultStrudelPlayback

    // Act
    const playback = await playbackLoader(buildPlaybackHooks())
    await playback.evaluateCode('s("bd sd")')

    // Assert
    const libraryLoadOrder = mockLoadSoundLibrary.mock.invocationCallOrder[0] ?? 0
    const evaluateOrder = mockEvaluateFunction.mock.invocationCallOrder[0] ?? 0
    expect(libraryLoadOrder).toBeGreaterThan(0)
    expect(libraryLoadOrder).toBeLessThan(evaluateOrder)
  })

  it('puts slider() and the draw functions in the evaluation scope', async () => {
    // Arrange
    const hooks = buildPlaybackHooks()

    // Act
    await loadDefaultStrudelPlayback(hooks)
    const scopeModules = mockScopeInitializer.mock.calls[0] ?? []

    // Assert
    expect(scopeModules).toContainEqual({ slider: mockSlider, sliderWithID: mockSliderWithId })
  })

  it('hands the sliders and widgets of each evaluation to the editor', async () => {
    // Arrange
    const hooks = buildPlaybackHooks()
    await loadDefaultStrudelPlayback(hooks)
    const meta = { miniLocations: [[0, 2]], widgets: [{ type: 'slider', from: 10, to: 13 }] }

    // Act
    callReplOption('afterEval', { meta, pattern: { getPainters: () => [] } })

    // Assert
    expect(hooks.onEvaluated).toHaveBeenCalledWith(meta)
    expect(mockDrawer.setDrawTime).toHaveBeenCalledWith([0, 0])
  })

  it('opens the draw window when the pattern paints a pianoroll or scope', async () => {
    // Arrange
    await loadDefaultStrudelPlayback(buildPlaybackHooks())

    // Act
    callReplOption('afterEval', { meta: {}, pattern: { getPainters: () => [vi.fn()] } })

    // Assert
    expect(mockDrawer.setDrawTime).toHaveBeenCalledWith([-2, 2])
  })

  it.each([
    [true, 'start'],
    [false, 'stop']
  ] as const)('runs the drawer while playing is %s', async (started, drawerMethod) => {
    // Arrange
    const hooks = buildPlaybackHooks()
    await loadDefaultStrudelPlayback(hooks)

    // Act
    callReplOption('onToggle', started)

    // Assert
    expect(mockDrawer[drawerMethod]).toHaveBeenCalledTimes(1)
    expect(hooks.onStopped).toHaveBeenCalledTimes(started ? 0 : 1)
  })

  it.each([
    ['before the next evaluation', 'beforeEval', undefined],
    ['when playing stops', 'onToggle', false]
  ] as const)(
    'stops and clears every visual %s while the editor canvas is there',
    async (_moment, replOption, optionArgument) => {
      // Arrange
      const hooks = {
        ...buildPlaybackHooks(),
        // jsdom has no 2D canvas; the loader only checks that the editor still has one.
        getDrawContext: vi.fn(() => ({}) as CanvasRenderingContext2D)
      }
      await loadDefaultStrudelPlayback(hooks)

      // Act
      callReplOption(replOption, optionArgument)

      // Assert
      expect(mockCleanupDraw).toHaveBeenCalledWith(true)
    }
  )

  it('leaves the visuals alone once the editor canvas is gone', async () => {
    // Arrange
    await loadDefaultStrudelPlayback(buildPlaybackHooks())

    // Act
    callReplOption('beforeEval', undefined)
    callReplOption('onToggle', false)

    // Assert
    expect(mockCleanupDraw).not.toHaveBeenCalled()
  })

  it('reports a pattern that fails to evaluate instead of claiming it plays', async () => {
    // Arrange
    const playback = await loadDefaultStrudelPlayback(buildPlaybackHooks())
    mockEvaluateFunction.mockImplementation(async () => {
      callReplOption('onEvalError', new Error('Unexpected token'))
    })

    // Act
    const evaluationResult = await playback.evaluateCode('s("bd"')

    // Assert
    expect(evaluationResult).toEqual({ success: false, errorMessage: 'Unexpected token' })
  })

  it('plays through the real loader wiring with mocked modules', async () => {
    // Arrange
    const { playPattern, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: loadDefaultStrudelPlayback
    })

    // Act
    await playPattern()

    // Assert
    expect(mockAudioInitializer).toHaveBeenCalledTimes(1)
    expect(mockEvaluateFunction).toHaveBeenCalledWith('s("bd sd")')
    expect(editorStatus.value).toBe('playing')
  })
})

describe('useStrudelEditor', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it.each([
    ['the saved code', 's("hh*16")', 's("hh*16")'],
    ['the default example, with nothing saved', null, 's("bd sd")']
  ])('opens on %s', (_case, savedCode, expectedCode) => {
    // Arrange
    if (savedCode !== null) {
      localStorage.setItem(STRUDEL_SAVED_CODE_STORAGE_KEY, savedCode)
    }

    // Act
    const { patternCode } = useStrudelEditor({ initialExamples: buildExampleList() })

    // Assert
    expect(patternCode.value).toBe(expectedCode)
  })

  it('renders the presets the code names as soon as it loads and again when it changes', async () => {
    // Arrange
    setActivePinia(createPinia())
    const renderPresets = vi.spyOn(useInstruments(), 'ensureRenderedForCode').mockResolvedValue()
    localStorage.setItem(STRUDEL_SAVED_CODE_STORAGE_KEY, 'note("a1").s("stoner_chord")')

    // Act
    const { updatePatternCode } = useStrudelEditor({ initialExamples: buildExampleList() })
    updatePatternCode('s("garagekit_kick")')
    await nextTick()

    // Assert
    expect(renderPresets.mock.calls).toEqual([
      ['note("a1").s("stoner_chord")'],
      ['s("garagekit_kick")']
    ])
  })

  it('saves the code under a name, lists it and keeps it for the next visit', () => {
    // Arrange
    const firstVisit = useStrudelEditor({ initialExamples: buildExampleList() })
    firstVisit.updatePatternCode('s("cp*3")')

    // Act
    firstVisit.savePattern('My beat')
    const nextVisit = useStrudelEditor({ initialExamples: buildExampleList() })

    // Assert
    expect(firstVisit.savedPatterns.value).toEqual([
      { id: 'saved-my-beat', label: 'My beat', code: 's("cp*3")' }
    ])
    expect(nextVisit.savedPatterns.value).toEqual(firstVisit.savedPatterns.value)
    expect(localStorage.getItem(STRUDEL_SAVED_PATTERNS_STORAGE_KEY)).toBe(
      '[{"name":"My beat","code":"s(\\"cp*3\\")"}]'
    )
  })

  it('replaces a save under the same name and deletes one by its id', () => {
    // Arrange
    const { savePattern, deleteSavedPattern, updatePatternCode, savedPatterns } = useStrudelEditor({
      initialExamples: buildExampleList()
    })
    savePattern('Keep')
    savePattern('My beat')
    updatePatternCode('s("hh*8")')
    savePattern('my beat')

    // Act
    deleteSavedPattern('saved-keep')

    // Assert
    expect(savedPatterns.value).toEqual([
      { id: 'saved-my-beat', label: 'my beat', code: 's("hh*8")' }
    ])
  })

  it('loads a save by its id, as it does an example or a tune', () => {
    // Arrange
    localStorage.setItem(
      STRUDEL_SAVED_PATTERNS_STORAGE_KEY,
      JSON.stringify([{ name: 'Night drive', code: 'note("c2 g2")' }])
    )
    const { selectPattern, patternCode } = useStrudelEditor({
      initialExamples: buildExampleList()
    })

    // Act
    const found = selectPattern('saved-night-drive')

    // Assert
    expect(found).toBe(true)
    expect(patternCode.value).toBe('note("c2 g2")')
  })

  it.each([
    ['typed code', 'updatePatternCode', 's("cp*3")', 's("cp*3")'],
    ['a picked example', 'selectExample', 'four-floor', 's("bd*4")']
  ] as const)('saves %s to local storage', async (_case, action, argument, expectedSaved) => {
    // Arrange
    const editor = useStrudelEditor({ initialExamples: buildExampleList() })

    // Act
    editor[action](argument)
    await nextTick()

    // Assert
    expect(localStorage.getItem(STRUDEL_SAVED_CODE_STORAGE_KEY)).toBe(expectedSaved)
  })

  it('starts on the default example code', () => {
    // Arrange
    const exampleList = buildExampleList()

    // Act
    const { selectedExampleId, patternCode, editorStatus } = useStrudelEditor({
      initialExamples: exampleList,
      initialExampleId: 'four-floor',
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Assert
    expect(selectedExampleId.value).toBe('four-floor')
    expect(patternCode.value).toBe('s("bd*4")')
    expect(editorStatus.value).toBe('idle')
  })

  it('loads the selected example code and clears the previous status', async () => {
    // Arrange
    const { selectExample, selectedExampleId, patternCode, playPattern, editorStatus } =
      useStrudelEditor({
        initialExamples: buildExampleList(),
        playbackLoader: async () => buildSuccessfulPlayback()
      })
    await playPattern()

    // Act
    selectExample('four-floor')

    // Assert
    expect(selectedExampleId.value).toBe('four-floor')
    expect(patternCode.value).toBe('s("bd*4")')
    expect(editorStatus.value).toBe('idle')
  })

  it('reports loading from Play until the pattern is evaluated, and not after', async () => {
    // Arrange
    const finishers: Array<() => void> = []
    const slowPlayback: StrudelPlayback = {
      ...buildSuccessfulPlayback(),
      evaluateCode: vi.fn(
        () =>
          new Promise<{ success: boolean }>((resolve) =>
            finishers.push(() => resolve({ success: true }))
          )
      )
    }
    const { playPattern, isLoading } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => slowPlayback
    })
    const loadingBeforePlay = isLoading.value

    // Act
    const playing = playPattern()
    await vi.waitFor(() => expect(finishers.length).toBe(1))
    const loadingWhileWaiting = isLoading.value
    finishers[0]()
    await playing

    // Assert
    expect(loadingBeforePlay).toBe(false)
    expect(loadingWhileWaiting).toBe(true)
    expect(isLoading.value).toBe(false)
  })

  it('stops reporting loading when the pattern fails to evaluate', async () => {
    // Arrange
    const failingPlayback: StrudelPlayback = {
      ...buildSuccessfulPlayback(),
      evaluateCode: vi.fn(async () => ({ success: false, errorMessage: 'bad code' }))
    }
    const { playPattern, isLoading } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => failingPlayback
    })

    // Act
    await playPattern()

    // Assert
    expect(isLoading.value).toBe(false)
  })

  it('keeps the current code when the example id is unknown', () => {
    // Arrange
    const { selectExample, patternCode } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })
    const codeBeforeSelection = patternCode.value

    // Act
    selectExample('missing-pattern')

    // Assert
    expect(patternCode.value).toBe(codeBeforeSelection)
  })

  it('updates the code as the player types', () => {
    // Arrange
    const { updatePatternCode, patternCode } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Act
    updatePatternCode('s("hh*8")')

    // Assert
    expect(patternCode.value).toBe('s("hh*8")')
  })

  it('marks playing after the pattern evaluates', async () => {
    // Arrange
    const playback = buildSuccessfulPlayback()
    const { playPattern, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })

    // Act
    await playPattern()

    // Assert
    expect(playback.evaluateCode).toHaveBeenCalledWith('s("bd sd")')
    expect(editorStatus.value).toBe('playing')
  })

  it('reuses one playback instance across repeated plays', async () => {
    // Arrange
    let loaderCalls = 0
    const playback = buildSuccessfulPlayback()
    const { playPattern } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => {
        loaderCalls += 1
        return playback
      }
    })

    // Act
    await playPattern()
    await playPattern()

    // Assert
    expect(loaderCalls).toBe(1)
    expect(playback.evaluateCode).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['nothing has played yet', [], false],
    ['the code playing is the code shown', ['play'], false],
    ['the code was edited after it started', ['play', 'edit'], true],
    ['the edit was run with Update', ['play', 'edit', 'play'], false],
    ['the edit was undone', ['play', 'edit', 'undo'], false],
    ['playing has stopped', ['play', 'edit', 'stop'], false]
  ] as const)(
    'reports unplayed changes as %s: %s',
    async (_case, steps, expectedUnplayedChanges) => {
      // Arrange
      const { playPattern, stopPattern, updatePatternCode, hasUnplayedChanges } = useStrudelEditor({
        initialExamples: buildExampleList(),
        playbackLoader: async () => buildSuccessfulPlayback()
      })
      const runStep = async (step: (typeof steps)[number]): Promise<void> => {
        if (step === 'play') {
          await playPattern()
        } else if (step === 'stop') {
          await stopPattern()
        } else {
          updatePatternCode(step === 'edit' ? 's("hh*8")' : 's("bd sd")')
        }
      }

      // Act
      await steps.reduce<Promise<void>>(
        (previousStep, step) => previousStep.then(() => runStep(step)),
        Promise.resolve()
      )

      // Assert
      expect(hasUnplayedChanges.value).toBe(expectedUnplayedChanges)
    }
  )

  it.each([
    ['an example', 'selectExample', 'four-floor'],
    ['an electro tune', 'selectElectroTune', ELECTRO_TUNES[0].id],
    ['a pattern by its id', 'selectPattern', 'four-floor']
  ] as const)('stops the music when %s is loaded over it', async (_kind, loader, patternId) => {
    // Arrange
    const playback = buildSuccessfulPlayback()
    const editor = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    await editor.playPattern()

    // Act
    editor[loader](patternId)

    // Assert
    await vi.waitFor(() => {
      expect(playback.stopPlayback).toHaveBeenCalledTimes(1)
    })
    expect(editor.editorStatus.value).toBe('idle')
  })

  it('loads a pattern without stopping anything when nothing plays', async () => {
    // Arrange
    const playback = buildSuccessfulPlayback()
    const { selectExample } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })

    // Act
    selectExample('four-floor')

    // Assert
    expect(playback.stopPlayback).not.toHaveBeenCalled()
  })

  it('plays a clicked pattern only once the old one has stopped', async () => {
    // Arrange
    const callOrder: string[] = []
    const playback: StrudelPlayback = {
      ...buildSuccessfulPlayback(),
      evaluateCode: vi.fn(async (patternCode: string) => {
        callOrder.push(`play ${patternCode}`)
        return { success: true }
      }),
      stopPlayback: vi.fn(async () => {
        await Promise.resolve()
        callOrder.push('stop')
      })
    }
    const editor = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    await editor.playPattern()
    callOrder.length = 0

    // Act
    editor.selectPattern('four-floor')
    await editor.playLoadedPattern()

    // Assert
    expect(callOrder).toEqual(['stop', `play ${editor.patternCode.value}`])
    expect(editor.editorStatus.value).toBe('playing')
  })

  it('leaves a clicked pattern playing when the address then loads it again', async () => {
    // Arrange
    const playback = buildSuccessfulPlayback()
    const editor = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    editor.selectPattern('four-floor')
    await editor.playLoadedPattern()

    // Act
    const isLoaded = editor.selectPattern('four-floor')
    await nextTick()

    // Assert
    expect(isLoaded).toBe(true)
    expect(playback.stopPlayback).not.toHaveBeenCalled()
    expect(editor.editorStatus.value).toBe('playing')
  })

  it('stops the old pattern when edited code fails, rather than leave it playing', async () => {
    // Arrange
    const playback = buildSuccessfulPlayback()
    const { playPattern, updatePatternCode, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    await playPattern()
    vi.mocked(playback.evaluateCode).mockResolvedValueOnce({
      success: false,
      errorMessage: 'bad pattern'
    })
    updatePatternCode('s("bd sd"')

    // Act
    await playPattern()

    // Assert
    expect(playback.stopPlayback).toHaveBeenCalledTimes(1)
    expect(editorStatus.value).toBe('error')
  })

  it('reports evaluation failures instead of playing', async () => {
    // Arrange
    const failingPlayback: StrudelPlayback = {
      evaluateCode: vi.fn(async () => ({ success: false, errorMessage: 'bad pattern' })),
      stopPlayback: vi.fn(async () => {}),
      renderToWav: vi.fn(async () => ({ success: true })),
      renderToWavBytes: vi.fn(async () => ({ success: true })),
      renderToMidi: vi.fn(async () => ({ success: true })),
      measureRepetition: vi.fn(async () => 1),
      readPosition: vi.fn(() => ({ cycle: 0, cyclesPerSecond: 0.5 })),
      seekToCycle: vi.fn(),
      measureLoop: vi.fn(() => 1),
      measureLanes: vi.fn(() => []),
      setVolume: vi.fn()
    }
    const { playPattern, editorStatus, errorMessage } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => failingPlayback
    })

    // Act
    await playPattern()

    // Assert
    expect(editorStatus.value).toBe('error')
    expect(errorMessage.value).toBe('bad pattern')
  })

  it('reports a loader throw as an editor error', async () => {
    // Arrange
    const { playPattern, editorStatus, errorMessage } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => {
        throw new Error('audio unavailable')
      }
    })

    // Act
    await playPattern()

    // Assert
    expect(editorStatus.value).toBe('error')
    expect(errorMessage.value).toBe('audio unavailable')
  })

  it('starts Play from the cycle picked on the timeline, then measures its loop', async () => {
    // Arrange
    const playback = { ...buildSuccessfulPlayback(), measureLoop: vi.fn(() => 2) }
    const { playPattern, seekToCycle, loopBars } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    seekToCycle(1.5)

    // Act
    await playPattern()

    // Assert
    expect(playback.seekToCycle).toHaveBeenCalledWith(1.5)
    expect(vi.mocked(playback.seekToCycle).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(playback.evaluateCode).mock.invocationCallOrder[0] ?? 0
    )
    expect(loopBars.value).toBe(2)
  })

  it('pauses at the playing position and resumes from it on the next Play', async () => {
    // Arrange
    const playback = {
      ...buildSuccessfulPlayback(),
      readPosition: vi.fn(() => ({ cycle: 6.5, cyclesPerSecond: 0.5 }))
    }
    const { playPattern, stopPattern, holdPlayingPosition, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    await playPattern()

    // Act
    holdPlayingPosition()
    await stopPattern()
    await playPattern()

    // Assert
    expect(playback.stopPlayback).toHaveBeenCalledTimes(1)
    expect(playback.seekToCycle).toHaveBeenLastCalledWith(6.5)
    expect(editorStatus.value).toBe('playing')
  })

  it('stops playback and returns to idle', async () => {
    // Arrange
    const playback = buildSuccessfulPlayback()
    const { playPattern, stopPattern, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => playback
    })
    await playPattern()

    // Act
    await stopPattern()

    // Assert
    expect(playback.stopPlayback).toHaveBeenCalledTimes(1)
    expect(editorStatus.value).toBe('idle')
  })

  it('reports a stop failure as an editor error', async () => {
    // Arrange
    const stoppingPlayback: StrudelPlayback = {
      evaluateCode: vi.fn(async () => ({ success: true })),
      stopPlayback: vi.fn(async () => {
        throw new Error('stop failed')
      }),
      renderToWav: vi.fn(async () => ({ success: true })),
      renderToWavBytes: vi.fn(async () => ({ success: true })),
      renderToMidi: vi.fn(async () => ({ success: true })),
      measureRepetition: vi.fn(async () => 1),
      readPosition: vi.fn(() => ({ cycle: 0, cyclesPerSecond: 0.5 })),
      seekToCycle: vi.fn(),
      measureLoop: vi.fn(() => 1),
      measureLanes: vi.fn(() => []),
      setVolume: vi.fn()
    }
    const { playPattern, stopPattern, editorStatus, errorMessage } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => stoppingPlayback
    })
    await playPattern()

    // Act
    await stopPattern()

    // Assert
    expect(editorStatus.value).toBe('error')
    expect(errorMessage.value).toBe('stop failed')
  })

  it('exposes the electro tune list from config', () => {
    // Arrange
    const { electroTunes } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Act
    const tuneCount = electroTunes.length

    // Assert
    expect(tuneCount).toBe(ELECTRO_TUNES.length)
    expect(electroTunes.map((tune) => tune.id)).toContain('dust-and-diesel')
    expect(electroTunes.map((tune) => tune.label)).toEqual(ELECTRO_TUNES.map((tune) => tune.label))
  })

  it('loads an electro tune into the editor when selected', () => {
    // Arrange
    const { selectElectroTune, selectedExampleId, patternCode, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })
    const targetTune = ELECTRO_TUNES[0]

    // Act
    selectElectroTune(targetTune.id)

    // Assert
    expect(selectedExampleId.value).toBe(targetTune.id)
    expect(patternCode.value).toBe(targetTune.code)
    expect(editorStatus.value).toBe('idle')
  })

  it('ignores unknown electro tune ids', () => {
    // Arrange
    const { selectElectroTune, patternCode } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })
    const codeBeforeSelection = patternCode.value

    // Act
    selectElectroTune('missing-tune')

    // Assert
    expect(patternCode.value).toBe(codeBeforeSelection)
  })

  it('resets the timeline to the start when another pattern is loaded', () => {
    // Arrange
    const { seekToCycle, selectExample, startCycle, playheadCycle } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })
    seekToCycle(3)

    // Act
    selectExample(buildExampleList()[1].id)

    // Assert
    expect([startCycle.value, playheadCycle.value]).toEqual([0, 0])
  })

  it('starts with the drawer closed', () => {
    // Arrange
    const { activeTab } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Act
    const tabId = activeTab.value

    // Assert
    expect(tabId).toBeNull()
  })

  it('switches tabs and tracks the active one', () => {
    // Arrange
    const { setActiveTab, activeTab } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Act
    setActiveTab('songs')

    // Assert
    expect(activeTab.value).toBe('songs')
  })

  it('exposes the drawer tab list', () => {
    // Arrange
    const { tabList } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Act
    const tabLabels = tabList.map((tab) => tab.id)

    // Assert
    expect(tabLabels).toEqual([
      'songs',
      'midi',
      'instrument',
      'synth',
      'compose',
      'sets',
      'console',
      'settings',
      'flow',
      'outline',
      'hints'
    ])
  })

  it('writes a log entry when a pattern starts playing', async () => {
    // Arrange
    const { playPattern, logEntries } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })

    // Act
    await playPattern()

    // Assert
    expect(logEntries.value.length).toBeGreaterThan(0)
    expect(logEntries.value.some((entry) => entry.message.includes('Playing'))).toBe(true)
  })

  it('clears log entries', async () => {
    // Arrange
    const { playPattern, clearLogEntries, logEntries } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async () => buildSuccessfulPlayback()
    })
    await playPattern()

    // Act
    clearLogEntries()

    // Assert
    expect(logEntries.value).toEqual([])
  })
})

describe('STRUDEL_TABS', () => {
  it('lists the toolbar drawers in order, hints last', () => {
    // Arrange
    const expectedOrder = [
      'songs',
      'midi',
      'instrument',
      'synth',
      'compose',
      'sets',
      'console',
      'settings',
      'flow',
      'outline',
      'hints'
    ]

    // Act
    const actualOrder = STRUDEL_TABS.map((tab) => tab.id)

    // Assert
    expect(actualOrder).toEqual(expectedOrder)
  })
})

describe('ELECTRO_TUNES', () => {
  it('ships at least five famous electro tunes', () => {
    // Arrange
    const tuneCount = ELECTRO_TUNES.length

    // Act
    const hasEnough = tuneCount >= 5

    // Assert
    expect(hasEnough).toBe(true)
  })

  it.each(ELECTRO_TUNES.map((tune) => [tune.id, tune.label, tune.code]))(
    'electro tune "%s" has a label and playable code',
    (_id, label, code) => {
      // Arrange
      const labelText = label as string
      const patternCode = code as string

      // Act
      const hasLabel = labelText.length > 0
      const hasCode = patternCode.length > 0

      // Assert
      expect(hasLabel).toBe(true)
      expect(hasCode).toBe(true)
    }
  )

  it('keeps every electro tune id unique', () => {
    // Arrange
    const tuneIds = ELECTRO_TUNES.map((tune) => tune.id)

    // Act
    const uniqueIds = new Set(tuneIds)

    // Assert
    expect(uniqueIds.size).toBe(tuneIds.length)
  })
})

describe('useStrudelEditor editor attachment', () => {
  const buildEditorHandle = (): StrudelEditorHandle => ({
    applyEvaluation: vi.fn(),
    highlight: vi.fn(),
    clearHighlights: vi.fn(),
    getDrawContext: vi.fn(() => null),
    clearVisuals: vi.fn()
  })

  it('boxes no step while the highlight is off, and clears the boxes once when it goes off', async () => {
    // Arrange
    const editorHandle = buildEditorHandle()
    const capturedHooks: StrudelPlaybackHooks[] = []
    let isStepHighlightOn = true
    const { playPattern, attachEditor } = useStrudelEditor({
      initialExamples: buildExampleList(),
      isStepHighlightOn: () => isStepHighlightOn,
      playbackLoader: async (hooks) => {
        capturedHooks.push(hooks)
        return buildSuccessfulPlayback()
      }
    })
    attachEditor(editorHandle)
    await playPattern()

    // Act
    capturedHooks[0]?.onFrame(['hap'], 1)
    isStepHighlightOn = false
    capturedHooks[0]?.onFrame(['hap'], 2)
    capturedHooks[0]?.onFrame(['hap'], 3)

    // Assert
    expect(editorHandle.highlight).toHaveBeenCalledTimes(1)
    expect(editorHandle.clearHighlights).toHaveBeenCalledTimes(1)
  })

  it('routes evaluations, frames and stops to the attached editor', async () => {
    // Arrange
    const editorHandle = buildEditorHandle()
    const capturedHooks: StrudelPlaybackHooks[] = []
    const { playPattern, attachEditor } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async (hooks) => {
        capturedHooks.push(hooks)
        return buildSuccessfulPlayback()
      }
    })
    attachEditor(editorHandle)
    await playPattern()
    const meta = { miniLocations: [], widgets: [] }

    // Act
    capturedHooks[0]?.onEvaluated(meta)
    capturedHooks[0]?.onFrame(['hap'], 1.25)
    capturedHooks[0]?.onStopped()

    // Assert
    expect(editorHandle.applyEvaluation).toHaveBeenCalledWith(meta)
    expect(editorHandle.highlight).toHaveBeenCalledWith(['hap'], 1.25)
    expect(editorHandle.clearHighlights).toHaveBeenCalledTimes(1)
    expect(editorHandle.clearVisuals).toHaveBeenCalledTimes(1)
  })

  it('tracks the source offsets of the playing haps and clears them on stop', async () => {
    // Arrange
    const capturedHooks: StrudelPlaybackHooks[] = []
    const { playPattern, playingSourceOffsets } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async (hooks) => {
        capturedHooks.push(hooks)
        return buildSuccessfulPlayback()
      }
    })
    await playPattern()
    const hap = { context: { locations: [{ start: 12, end: 16 }] } }

    // Act
    capturedHooks[0]?.onFrame([hap], 1)
    const whilePlaying = playingSourceOffsets.value.map((list) => [...list])
    capturedHooks[0]?.onStopped()

    // Assert
    expect(whilePlaying).toEqual([[12]])
    expect(playingSourceOffsets.value).toEqual([])
  })

  it('stops reaching an editor once it is detached', async () => {
    // Arrange
    const editorHandle = buildEditorHandle()
    const capturedHooks: StrudelPlaybackHooks[] = []
    const { playPattern, attachEditor } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: async (hooks) => {
        capturedHooks.push(hooks)
        return buildSuccessfulPlayback()
      }
    })
    attachEditor(editorHandle)
    await playPattern()

    // Act
    attachEditor(null)
    capturedHooks[0]?.onFrame(['hap'], 1)

    // Assert
    expect(editorHandle.highlight).not.toHaveBeenCalled()
    expect(capturedHooks[0]?.getDrawContext()).toBeNull()
  })
})

describe('useStrudelEditor transcription', () => {
  it('loads a transcription into the editor and leaves the error state', async () => {
    // Arrange
    const transcriptionRunner = vi.fn().mockResolvedValue({
      kind: 'grid',
      beatsPerMinute: 100,
      bars: [{ steps: [{ drums: ['bd'], bassNote: null }], chord: null }]
    })
    const { patternCode, editorStatus, transcribeFiles, loadTranscription } = useStrudelEditor({
      transcriptionRunner
    })
    editorStatus.value = 'error'

    // Act
    await transcribeFiles([new File(['audio'], 'beat.mp3')])
    loadTranscription()

    // Assert
    expect(patternCode.value).toContain('setcps(100/60/4)')
    expect(patternCode.value).toContain('s("bd")')
    expect(editorStatus.value).toBe('idle')
  })

  it('measures one repetition of the code on screen for the export', async () => {
    // Arrange
    const playback = { ...buildSuccessfulPlayback(), measureRepetition: vi.fn(async () => 0.5) }
    const { patternCode, measureRepetition, repetitionCycles, editorStatus } = useStrudelEditor({
      initialExamples: buildExampleList(),
      playbackLoader: vi.fn(async () => playback)
    })

    // Act
    await measureRepetition()

    // Assert
    expect(playback.measureRepetition).toHaveBeenCalledWith(patternCode.value)
    expect(repetitionCycles.value).toBe(0.5)
    expect(editorStatus.value).toBe('idle')
  })

  describe('measuring the song for the export by itself', () => {
    const buildMeasuringEditor = () => {
      const playback = { ...buildSuccessfulPlayback(), measureRepetition: vi.fn(async () => 20) }
      const editor = useStrudelEditor({
        initialExamples: buildExampleList(),
        playbackLoader: vi.fn(async () => playback)
      })
      return { playback, ...editor }
    }

    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('measures the code on screen when the export section opens', async () => {
      // Arrange
      const { playback, patternCode, setActiveTab, repetitionCycles, isExportOpen } =
        buildMeasuringEditor()

      // Act
      setActiveTab('songs')
      isExportOpen.value = true
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)

      // Assert
      expect(playback.measureRepetition).toHaveBeenCalledWith(patternCode.value)
      expect(repetitionCycles.value).toBe(20)
    })

    it('measures again once the code changes while the export section is open', async () => {
      // Arrange
      const { playback, patternCode, setActiveTab, isExportOpen } = buildMeasuringEditor()
      setActiveTab('songs')
      isExportOpen.value = true
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)

      // Act
      patternCode.value = 's("bd sd")'
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)

      // Assert
      expect(playback.measureRepetition).toHaveBeenLastCalledWith('s("bd sd")')
    })

    it('forgets the old length as soon as the code changes', async () => {
      // Arrange
      const { patternCode, setActiveTab, isExportOpen, repetitionCycles } = buildMeasuringEditor()
      setActiveTab('songs')
      isExportOpen.value = true
      await nextTick()
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)
      expect(repetitionCycles.value).toBe(20)

      // Act
      patternCode.value = 's("hh*8")'
      await nextTick()

      // Assert
      expect(repetitionCycles.value).toBeNull()
    })

    it('reads the length of the playing song from what was played, without interrupting it', async () => {
      // Arrange
      const { playback, editorStatus, setActiveTab, isExportOpen, repetitionCycles } =
        buildMeasuringEditor()
      vi.mocked(playback.measureLoop).mockReturnValue(32)
      editorStatus.value = 'playing'

      // Act
      setActiveTab('songs')
      isExportOpen.value = true
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)

      // Assert
      expect(playback.measureRepetition).not.toHaveBeenCalled()
      expect(repetitionCycles.value).toBe(32)
    })

    it('leaves the music playing rather than measuring', async () => {
      // Arrange
      const { playback, editorStatus, setActiveTab, isExportOpen } = buildMeasuringEditor()
      editorStatus.value = 'playing'

      // Act
      setActiveTab('songs')
      isExportOpen.value = true
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)

      // Assert
      expect(playback.measureRepetition).not.toHaveBeenCalled()
    })

    it('measures nothing while another tab is open', async () => {
      // Arrange
      const { playback, patternCode, setActiveTab } = buildMeasuringEditor()
      setActiveTab('synth')

      // Act
      patternCode.value = 's("bd sd")'
      await vi.advanceTimersByTimeAsync(STRUDEL_EXPORT_MEASURE_DELAY_MS)

      // Assert
      expect(playback.measureRepetition).not.toHaveBeenCalled()
    })
  })

  it.each([
    ['wav', { success: true }, 'done', ''],
    ['midi', { success: true }, 'done', ''],
    ['wav', { success: false, errorMessage: 'bad pattern' }, 'error', 'bad pattern']
  ] as const)(
    'exports the code on screen as %s and reports %o',
    async (format, renderResult, status, error) => {
      // Arrange
      const playback = {
        ...buildSuccessfulPlayback(),
        renderToWav: vi.fn(async () => renderResult),
        renderToWavBytes: vi.fn(async () => renderResult),
        renderToMidi: vi.fn(async () => renderResult)
      }
      const { patternCode, exportPattern, exportStatus, exportError } = useStrudelEditor({
        initialExamples: buildExampleList(),
        playbackLoader: vi.fn(async () => playback)
      })
      const exportOptions = { format, startCycle: 0, endCycle: 1, sampleRate: 48000, fileName: '' }

      // Act
      await exportPattern(exportOptions)

      // Assert
      const render = format === 'midi' ? playback.renderToMidi : playback.renderToWav
      const otherRender = format === 'midi' ? playback.renderToWav : playback.renderToMidi
      expect(render).toHaveBeenCalledWith(patternCode.value, exportOptions, expect.any(AbortSignal))
      expect(otherRender).not.toHaveBeenCalled()
      expect(exportStatus.value).toBe(status)
      expect(exportError.value).toBe(error)
    }
  )
})

describe('useStrudelEditor song queue', () => {
  const [firstSong, secondSong] = ELECTRO_TUNES

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('plays the queued song once the playing one finishes its pass', async () => {
    // Arrange
    let cycle = 0
    const frameCallbacks: ((time: number) => void)[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) =>
      frameCallbacks.push(callback)
    )
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const evaluateCode = vi.fn(async () => ({ success: true }))
    const onQueueAdvance = vi.fn()
    const editor = useStrudelEditor({
      onQueueAdvance,
      playbackLoader: async () =>
        ({
          evaluateCode,
          stopPlayback: async () => undefined,
          readPosition: () => ({ cycle, cyclesPerSecond: 0.5 }),
          seekToCycle: () => undefined,
          measureLoop: () => 4,
          measureLanes: () => [],
          setVolume: () => undefined
        }) as unknown as StrudelPlayback
    })
    editor.selectPattern(firstSong.id)
    await editor.playPattern()
    editor.queuePattern(secondSong.id)
    const runFrame = (): void => frameCallbacks.shift()?.(0)
    await nextTick()
    runFrame()

    // Act
    cycle = 4
    runFrame()

    // Assert
    await vi.waitFor(() => expect(evaluateCode).toHaveBeenLastCalledWith(secondSong.code))
    expect(editor.queuedPatterns.value).toEqual([secondSong])
    expect(editor.queuePosition.value).toBe(0)
    expect(onQueueAdvance).toHaveBeenCalledWith(secondSong.id)
  })

  it('removes one queued song and ignores a pattern it does not know', () => {
    // Arrange
    const editor = useStrudelEditor()
    editor.queuePattern(firstSong.id)
    editor.queuePattern(secondSong.id)
    editor.queuePattern('no-such-song')

    // Act
    editor.removeQueuedPattern(0)

    // Assert
    expect(editor.queuedPatterns.value).toEqual([secondSong])
  })
})

describe('useStrudelEditor stepping through the queue', () => {
  const [firstSong, secondSong, thirdSong] = ELECTRO_TUNES
  const buildEditor = () =>
    useStrudelEditor({
      playbackLoader: async () =>
        ({
          evaluateCode: async () => ({ success: true }),
          stopPlayback: async () => undefined,
          readPosition: () => ({ cycle: 0, cyclesPerSecond: 0.5 }),
          seekToCycle: () => undefined,
          measureLoop: () => 4,
          measureLanes: () => [],
          setVolume: () => undefined
        }) as unknown as StrudelPlayback
    })

  beforeEach(() => localStorage.clear())

  const buildQueuedEditor = () => {
    const editor = buildEditor()
    ;[firstSong, secondSong, thirdSong].forEach((song) => editor.queuePattern(song.id))
    return editor
  }

  it.each([
    { steps: [1], to: firstSong, position: 0 },
    { steps: [1, 1], to: secondSong, position: 1 },
    { steps: [-1], to: thirdSong, position: 2 },
    { steps: [1, -1], to: thirdSong, position: 2 },
    { steps: [1, 1, 1, 1], to: firstSong, position: 0 }
  ] as const)(
    'plays queue entry $position after $steps, keeping every song queued',
    async ({ steps, to, position }) => {
      // Arrange
      const editor = buildQueuedEditor()

      // Act
      await steps.reduce<Promise<void>>(
        (previous, step) => previous.then(() => editor.skipSong(step)),
        Promise.resolve()
      )

      // Assert
      expect(editor.playingCode.value).toBe(to.code)
      expect(editor.queuePosition.value).toBe(position)
      expect(editor.queuedPatterns.value).toEqual([firstSong, secondSong, thirdSong])
    }
  )

  it('stays on the same entry when an earlier one is removed', async () => {
    // Arrange
    const editor = buildQueuedEditor()
    await editor.skipSong(1)
    await editor.skipSong(1)

    // Act
    editor.removeQueuedPattern(0)

    // Assert
    expect(editor.queuePosition.value).toBe(0)
    expect(editor.queuedPatterns.value).toEqual([secondSong, thirdSong])
  })
})
