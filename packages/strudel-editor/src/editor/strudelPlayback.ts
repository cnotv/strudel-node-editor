import { guardSpeechVoices } from './guardSpeechVoices'
import { requestPlaybackAudioSession, resumeOnTap, unlockAudio } from '@webgamekit/bass-midi'
import { createPinia, getActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import {
  BASS_SYNTH_HOLD_SECONDS,
  BASS_SYNTH_LEAD_SECONDS,
  BASS_SYNTH_RELEASE_SECONDS,
  BASS_SYNTH_RELEASE_SPAN,
  DEFAULT_CPS,
  EXPORT_DEFAULT_OPTIONS,
  STRUDEL_DRAW_TIME,
  STRUDEL_NO_DRAW_TIME,
  STRUDEL_SOUND_PREVIEW_LEAD_SECONDS,
  STRUDEL_SOUND_PREVIEW_NOTE,
  STRUDEL_SOUND_PREVIEW_SECONDS,
  STRUDEL_EXPORT_CANCELLED_MESSAGE,
  STRUDEL_MAX_SONG_CYCLES
} from './config'
import {
  downloadExportFile,
  readScheduledHaps,
  renderStrudelPatternToMp3,
  renderStrudelPatternToWav
} from './strudelOfflineRender'
import { createVolumeControl } from './playbackVolume'
import { groupHapsIntoLanes } from './timeline/timelineLanes'
import { findLoopBars, findPatternRepetition } from './patternRepetition'
import { isRecordModule, requireCallable, requireRecordModule, toCallable } from './strudelModules'
import { createSoundMute } from './soundMute'
import { createRenderQueue } from './renderQueue'
import { readSongSoundValues } from './songSounds'
import { useInstruments } from './instruments/useInstruments'
import { loadStrudelSoundLibrary } from './strudelSoundLibrary'
import type {
  StrudelEvaluationMeta,
  StrudelEvaluationResult,
  StrudelExportFormat,
  StrudelExportOptions,
  StrudelCodeCheck,
  StrudelPlayback,
  StrudelPlaybackHooks,
  StrudelLiveSong,
  StrudelPlaybackPosition,
  StrudelRenderResult,
  StrudelScheduledHap,
  StrudelUnknownCallable
} from './types'

type ReplCallbacks = {
  beforeEval: () => void
  onEvalError: (error: unknown) => void
  afterEval: (evaluation: unknown) => void
  onToggle: (started: unknown) => void
}

type StrudelEngine = {
  replFactory: StrudelUnknownCallable
  scopeInitializer: StrudelUnknownCallable
  audioInitializer: StrudelUnknownCallable
  contextGetter: StrudelUnknownCallable
  audioModule: Record<string, unknown>
  contextSetter: StrudelUnknownCallable
  scheduleHandler: unknown
  codeTranspiler: unknown
  scopeModules: unknown[]
}

const readAudioTime = (audioContext: unknown): number => {
  if (isRecordModule(audioContext) && typeof audioContext.currentTime === 'number') {
    return audioContext.currentTime
  }
  return 0
}

// Every Strudel import is lazy and comes after this module, so none reads the voices unguarded.
guardSpeechVoices(typeof window === 'undefined' ? undefined : window.speechSynthesis)

const resumeAudioContext = async (audioContext: unknown): Promise<void> => {
  if (!isRecordModule(audioContext)) {
    return
  }
  const resumeFunction = toCallable(audioContext.resume)
  if (resumeFunction === undefined) {
    return
  }
  await resumeFunction.call(audioContext)
}

const readCyclesPerSecond = (scheduler: unknown): number =>
  isRecordModule(scheduler) && typeof scheduler.cps === 'number' ? scheduler.cps : DEFAULT_CPS

/**
 * Builds the exporters that render the code offline and hand the file to the browser, unless the
 * export was cancelled while it rendered.
 * @param evaluateForExport - evaluates code to a pattern without playing it
 * @param readTempo - the playing tempo, in cycles a second
 * @returns a function that makes an exporter from a format and the writer of its file
 */
const createExportWriter =
  (evaluateForExport: (patternCode: string) => Promise<unknown>, readTempo: () => number) =>
  (
    format: StrudelExportFormat,
    writeFile: (
      pattern: unknown,
      cyclesPerSecond: number,
      exportOptions: StrudelExportOptions
    ) => Promise<ArrayBuffer | Uint8Array<ArrayBuffer>>
  ) =>
  async (
    patternCode: string,
    exportOptions: StrudelExportOptions,
    signal?: AbortSignal
  ): Promise<StrudelEvaluationResult> => {
    try {
      const pattern = await evaluateForExport(patternCode)
      const file = await writeFile(pattern, readTempo(), exportOptions)
      if (signal?.aborted) {
        return CANCELLED_EXPORT_RESULT
      }
      downloadExportFile(file, exportOptions.fileName, format)
      return { success: true }
    } catch (error) {
      return { success: false, errorMessage: describeError(error) }
    }
  }

const readSchedulerPosition = (scheduler: unknown): StrudelPlaybackPosition => {
  const now = isRecordModule(scheduler) ? toCallable(scheduler.now) : undefined
  const cycle: unknown = now?.call(scheduler)
  return {
    cycle: typeof cycle === 'number' ? cycle : 0,
    cyclesPerSecond: readCyclesPerSecond(scheduler)
  }
}

const callSchedulerMethod = (scheduler: unknown, method: 'pause' | 'start'): unknown =>
  isRecordModule(scheduler) ? toCallable(scheduler[method])?.call(scheduler) : undefined

const createSchedulerControls = (readScheduler: () => unknown) => ({
  seekToCycle: (cycle: number): void => seekScheduler(readScheduler(), cycle),
  pausePlayback: (): void => void callSchedulerMethod(readScheduler(), 'pause'),
  resumePlayback: async (): Promise<void> =>
    void (await callSchedulerMethod(readScheduler(), 'start'))
})

/**
 * Pinned `@strudel/core` 1.2.6 has no `setCycle`. Its Cyclist queries each tick from
 * `lastEnd` and re-anchors its clock to that cycle on the tick after
 * `num_ticks_since_cps_change` returns to 0, so setting both moves a running scheduler and
 * sets where a stopped one starts, since `start()` keeps `lastEnd`. `lastBegin` is what
 * `now()` counts from, set too so the playhead does not jump back until that tick.
 * @param scheduler - the REPL's Cyclist
 * @param cycle - the cycle to play from
 */
const seekScheduler = (scheduler: unknown, cycle: number): void => {
  if (!isRecordModule(scheduler)) {
    return
  }
  Reflect.set(scheduler, 'lastEnd', cycle)
  Reflect.set(scheduler, 'lastBegin', cycle)
  Reflect.set(scheduler, 'num_ticks_since_cps_change', 0)
}
const readHapsFromStart = (
  pattern: unknown,
  cycleCount: number,
  cyclesPerSecond: number
): StrudelScheduledHap[] =>
  readScheduledHaps(
    pattern,
    { ...EXPORT_DEFAULT_OPTIONS, startCycle: 0, endCycle: cycleCount },
    cyclesPerSecond
  )

const createSongSoundReader =
  (
    evaluate: (patternCode: string) => Promise<unknown>,
    readHaps: (pattern: unknown, cycleCount: number) => StrudelScheduledHap[]
  ) =>
  async (patternCode: string): Promise<Record<string, unknown>[]> =>
    readSongSoundValues(readHaps(await evaluate(patternCode), STRUDEL_MAX_SONG_CYCLES))

const readRegisteredSoundNames = (audioModule: Record<string, unknown>): string[] => {
  const soundMap = requireRecordModule(audioModule.soundMap)
  return Object.keys(requireCallable(soundMap.get).call(soundMap) ?? {}).map((name) =>
    name.toLowerCase()
  )
}

const createCodeChecker =
  (
    evaluate: (patternCode: string) => Promise<unknown>,
    readHaps: (pattern: unknown, cycleCount: number) => StrudelScheduledHap[],
    audioModule: Record<string, unknown>
  ) =>
  async (patternCode: string, cycleCount: number): Promise<StrudelCodeCheck> => {
    try {
      const haps = readHaps(await evaluate(patternCode), cycleCount)
      return {
        errorMessage: '',
        soundValues: readSongSoundValues(haps),
        knownSoundNames: readRegisteredSoundNames(audioModule)
      }
    } catch (error) {
      return { errorMessage: describeError(error), soundValues: [], knownSoundNames: [] }
    }
  }

const readAudioController = (audioModule: Record<string, unknown>): unknown =>
  toCallable(audioModule.getSuperdoughAudioController)?.call(audioModule)

// One context for the page, as superdough keeps one: browsers cap how many can be open, so a
// new one per visit to the editor would eventually play nothing.
const pageAudio: { context: AudioContext | null } = { context: null }

/**
 * The audio context Strudel will play through, created on the first Play and resumed on every
 * one, synchronously while the tap is still being handled. iOS lets a page start audio only
 * inside the tap, and the engine download that follows outlasts it, which left the context
 * suspended and silent.
 * @returns the unlocked context, or null where the browser has no Web Audio
 */
const unlockPageAudioContext = (): AudioContext | null => {
  if (typeof AudioContext === 'undefined') {
    return null
  }
  requestPlaybackAudioSession()
  const audioContext = pageAudio.context ?? new AudioContext()
  // Reached without a tap, as when a host starts a song from a timer or on load, the first tap
  // anywhere on the page runs this same unlock.
  if (pageAudio.context === null) resumeOnTap(audioContext)
  pageAudio.context = audioContext
  unlockAudio(audioContext)
  return audioContext
}

// Used when the host app has no active Pinia, or a second copy of it, so the presets still render.
const ownPinia: { instance: Pinia | null } = { instance: null }

const readInstrumentStore = (): ReturnType<typeof useInstruments> => {
  const activePinia = getActivePinia()
  if (activePinia !== undefined) {
    return useInstruments(activePinia)
  }
  ownPinia.instance ??= createPinia()
  return useInstruments(ownPinia.instance)
}

/**
 * Renders the instrument presets the code names. Play waits for them, so the editor also calls
 * this as soon as code loads or changes: rendering a preset takes seconds, and done at Play it
 * held back both the sound and the timeline. It uses the host's active Pinia, or one of its own
 * when there is none, so a host never has to set one up for the presets to sound.
 * @param patternCode - Strudel code about to be played, exported or shown
 * @returns once every named preset is rendered
 * @throws {Error} naming each preset that could not be rendered, so a silent sound has a reason
 */
export const prepareInstrumentsForCode = (patternCode: string): Promise<void> =>
  readInstrumentStore().ensureRenderedForCode(patternCode)

const toUnknownList = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/**
 * Where in the evaluated code each sounding note comes from: the start of every location of
 * the hap. Strudel does not list the head of a chain first for chained controls, so the caller
 * picks the leftmost owner.
 * @param haps - the haps sounding now
 * @returns one list of source offsets per hap that has locations
 */
export const readHapSourceOffsets = (haps: unknown[]): number[][] =>
  haps.flatMap((hap) => {
    const context = isRecordModule(hap) ? hap.context : undefined
    const locations = isRecordModule(context) ? toUnknownList(context.locations) : []
    const starts = locations.flatMap((location) =>
      isRecordModule(location) && typeof location.start === 'number' ? [location.start] : []
    )
    return starts.length === 0 ? [] : [starts]
  })

/**
 * Where the transpiler found mini-notation and widgets in the code just evaluated.
 * @param evaluation - the object the REPL hands to afterEval
 * @returns the locations and widget configs, empty when absent
 */
export const readEvaluationMeta = (evaluation: unknown): StrudelEvaluationMeta => {
  const meta = isRecordModule(evaluation) ? evaluation.meta : undefined
  return isRecordModule(meta)
    ? { miniLocations: toUnknownList(meta.miniLocations), widgets: toUnknownList(meta.widgets) }
    : { miniLocations: [], widgets: [] }
}

// Twice the song limit, so a loop longer than the limit is seen to repeat or not.
// The engine cannot stop a render half way, so a cancel is honoured at the one point left to
// honour it: before the file is handed to the browser.
const CANCELLED_EXPORT_RESULT: StrudelEvaluationResult = {
  success: false,
  errorMessage: STRUDEL_EXPORT_CANCELLED_MESSAGE
}

const SONG_SCAN_CYCLES = STRUDEL_MAX_SONG_CYCLES * 2

const readEvaluationCode = (evaluation: unknown): string =>
  isRecordModule(evaluation) && typeof evaluation.code === 'string' ? evaluation.code : ''

const patternHasPainters = (evaluation: unknown): boolean => {
  const pattern = isRecordModule(evaluation) ? evaluation.pattern : undefined
  const getPainters = isRecordModule(pattern) ? toCallable(pattern.getPainters) : undefined
  return getPainters !== undefined && toUnknownList(getPainters.call(pattern)).length > 0
}

const isActiveAt =
  (time: number) =>
  (hap: unknown): boolean => {
    const isActive = isRecordModule(hap) ? toCallable(hap.isActive) : undefined
    return isActive !== undefined && isActive.call(hap, time) === true
  }

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Pattern failed to evaluate'

const loadStrudelEngine = async (): Promise<StrudelEngine> => {
  const [
    coreModule,
    miniModule,
    webaudioModule,
    tonalModule,
    transpilerModule,
    drawModule,
    midiModule
  ]: unknown[] = await Promise.all([
    import('@strudel/core'),
    import('@strudel/mini'),
    import('@strudel/webaudio'),
    import('@strudel/tonal'),
    import('@strudel/transpiler'),
    import('@strudel/draw'),
    import('@strudel/midi/midi.mjs')
  ])
  // Importing the editor module registers _pianoroll, _scope and the other inline widgets
  // with the transpiler, and supplies the sliderWithID that slider() is rewritten into.
  const { slider, sliderWithID } = await import('@strudel/codemirror')
  if (
    !isRecordModule(coreModule) ||
    !isRecordModule(webaudioModule) ||
    !isRecordModule(transpilerModule)
  ) {
    throw new Error('Strudel modules failed to load')
  }
  if (
    typeof webaudioModule.webaudioOutput !== 'function' ||
    typeof transpilerModule.transpiler !== 'function'
  ) {
    throw new Error('Strudel modules failed to load')
  }
  return {
    replFactory: requireCallable(coreModule.repl),
    scopeInitializer: requireCallable(coreModule.evalScope),
    audioInitializer: requireCallable(webaudioModule.initAudio),
    contextGetter: requireCallable(webaudioModule.getAudioContext),
    audioModule: webaudioModule,
    contextSetter: requireCallable(webaudioModule.setAudioContext),
    scheduleHandler: webaudioModule.webaudioOutput,
    codeTranspiler: transpilerModule.transpiler,
    scopeModules: [
      miniModule,
      webaudioModule,
      tonalModule,
      coreModule,
      drawModule,
      midiModule,
      { slider, sliderWithID }
    ]
  }
}

/**
 * Runs pianoroll and scope painters and moves the playhead highlight each frame. The
 * painters only draw once a canvas exists: given none, `@strudel/draw` falls back to a
 * full-window canvas pinned over the whole page.
 * @param hooks - the editor callbacks to report frames to
 * @returns the Drawer, started and stopped with the scheduler
 */
/**
 * `.pianoroll()`, `.scope()` and the other visuals each run their own animation, which an
 * evaluation that no longer calls them never stops, so they kept drawing after their code was
 * gone. strudel.cc clears them before every evaluation and on stop, and so does this; only
 * while the editor's canvas exists, since `cleanupDraw` puts a full-window canvas over the
 * page when it finds none.
 * @param hooks - the editor callbacks, which report whether its canvas is there
 * @returns a function that stops and clears every visual
 */
const createVisualsCleanup = async (hooks: StrudelPlaybackHooks): Promise<() => void> => {
  const { cleanupDraw } = await import('@strudel/draw')
  return () => {
    if (hooks.getDrawContext() !== null) {
      cleanupDraw(true)
    }
  }
}

const createPlaybackDrawer = async (hooks: StrudelPlaybackHooks) => {
  const { Drawer } = await import('@strudel/draw')
  return new Drawer((haps, time, _drawer, painters) => {
    hooks.onFrame(haps.filter(isActiveAt(time)), time)
    const drawContext = hooks.getDrawContext()
    if (drawContext === null) {
      return
    }
    painters.forEach((painter) => toCallable(painter)?.(drawContext, time, haps, STRUDEL_DRAW_TIME))
  }, STRUDEL_DRAW_TIME)
}

/**
 * Evaluates code and renders it, handing back the file or the reason it failed rather than
 * downloading it.
 * @param evaluate - evaluates the code without playing it
 * @param render - renders an evaluated pattern to a WAV file
 * @returns the file, or the error message
 */
const renderWavBytes = async (
  evaluate: () => Promise<unknown>,
  render: (pattern: unknown) => Promise<ArrayBuffer>
): Promise<StrudelRenderResult> => {
  try {
    return { success: true, file: await render(await evaluate()) }
  } catch (error) {
    return { success: false, errorMessage: describeError(error) }
  }
}

/**
 * Writes an evaluated pattern's notes as a MIDI file.
 * @param pattern - the evaluated pattern
 * @param cyclesPerSecond - the tempo the pattern set
 * @param exportOptions - the cycle range
 * @returns the file
 */
const writeMidiFile = async (
  pattern: unknown,
  cyclesPerSecond: number,
  exportOptions: StrudelExportOptions
): Promise<Uint8Array<ArrayBuffer>> => {
  const { buildPatternMidi } = await import('./patternMidi')
  return buildPatternMidi(readScheduledHaps(pattern, exportOptions, cyclesPerSecond), {
    beginCycle: exportOptions.startCycle,
    cyclesPerSecond
  })
}

/**
 * Evaluates a pattern and writes its notes as a MIDI file, returning it rather than downloading it.
 * @param evaluate - evaluates the code and gives the pattern
 * @param readCyclesPerSecond - the tempo the code set, read once it has been evaluated
 * @param exportOptions - the cycle range
 * @returns the file, or the reason it could not be made
 */
const renderMidiBytes = async (
  evaluate: () => Promise<unknown>,
  readCyclesPerSecond: () => number,
  exportOptions: StrudelExportOptions
): Promise<StrudelRenderResult> => {
  try {
    const pattern = await evaluate()
    const cyclesPerSecond = readCyclesPerSecond()
    const { buildPatternMidi } = await import('./patternMidi')
    const bytes = buildPatternMidi(readScheduledHaps(pattern, exportOptions, cyclesPerSecond), {
      beginCycle: exportOptions.startCycle,
      cyclesPerSecond
    })
    return {
      success: true,
      file: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    }
  } catch (error) {
    return { success: false, errorMessage: describeError(error) }
  }
}

/**
 * Loads the Strudel engine on demand, starts audio, loads the default sample kit and
 * returns a playback handle around one REPL (read-eval-print loop) instance. Evaluations
 * report their sliders and widgets, and every frame its playing notes, to the hooks.
 * @param hooks - where the editor receives evaluations, frames and the drawing canvas
 * @returns functions to evaluate code and stop playback
 */
export const loadDefaultStrudelPlayback = async (
  hooks: StrudelPlaybackHooks
): Promise<StrudelPlayback> => {
  // Before the first await, so it runs inside the tap that pressed Play.
  const gestureAudioContext = unlockPageAudioContext()
  const engine = await loadStrudelEngine()
  if (gestureAudioContext !== null) {
    engine.contextSetter(gestureAudioContext)
  }
  await engine.audioInitializer()
  const audioContext: unknown = engine.contextGetter()
  await resumeAudioContext(audioContext)
  await loadStrudelSoundLibrary()
  await engine.scopeInitializer(...engine.scopeModules)
  const drawer = await createPlaybackDrawer(hooks)
  const cleanupVisuals = await createVisualsCleanup(hooks)
  let replScheduler: unknown = null
  let latestEvaluationError: unknown = null
  let latestPattern: unknown = null
  let latestCode = ''
  const volumeControl = createVolumeControl(() => readAudioController(engine.audioModule))
  const soundMute = createSoundMute()
  const callbacks: ReplCallbacks = {
    beforeEval: cleanupVisuals,
    // The REPL reports a failed evaluation here and never rejects, so a typo would
    // otherwise read as playing.
    onEvalError: (error) => {
      latestEvaluationError = error
    },
    afterEval: (evaluation) => {
      latestPattern = isRecordModule(evaluation) ? (evaluation.pattern ?? null) : null
      latestCode = readEvaluationCode(evaluation)
      hooks.onEvaluated(readEvaluationMeta(evaluation))
      drawer.setDrawTime(patternHasPainters(evaluation) ? STRUDEL_DRAW_TIME : STRUDEL_NO_DRAW_TIME)
      drawer.invalidate(replScheduler)
    },
    onToggle: (started) => {
      if (started === true) {
        drawer.start(replScheduler)
        return
      }
      drawer.stop()
      cleanupVisuals()
      hooks.onStopped()
    }
  }
  const replInstance: unknown = await engine.replFactory({
    // Pinned @strudel/core 1.2.6 schedules through defaultOutput; newer Strudel renamed
    // it to onSchedule, so this key has to move with the pinned version.
    defaultOutput: soundMute.muteOutput(requireCallable(engine.scheduleHandler)),
    getTime: () => readAudioTime(audioContext),
    transpiler: engine.codeTranspiler,
    ...callbacks
  })
  if (!isRecordModule(replInstance)) {
    throw new Error('Strudel modules failed to load')
  }
  replScheduler = replInstance.scheduler
  const evaluateFunction = requireCallable(replInstance.evaluate)
  const stopFunction = requireCallable(replInstance.stop)

  // Exporting evaluates without starting the scheduler, so nothing plays while a file renders.
  const evaluateForExport = async (patternCode: string): Promise<unknown> => {
    await stopFunction()
    await prepareInstrumentsForCode(patternCode)
    latestEvaluationError = null
    const pattern: unknown = await evaluateFunction(patternCode, false)
    if (latestEvaluationError !== null || pattern === undefined) {
      throw new Error(describeError(latestEvaluationError))
    }
    return pattern
  }

  const readOpeningHaps = (pattern: unknown, cycleCount: number): StrudelScheduledHap[] =>
    readHapsFromStart(pattern, cycleCount, readCyclesPerSecond(replScheduler))

  const exportAs = createExportWriter(
    (patternCode) => evaluateForExport(patternCode),
    () => readCyclesPerSecond(replScheduler)
  )

  return {
    evaluateCode: async (patternCode: string): Promise<StrudelEvaluationResult> => {
      // Each Play or Update is a tap, and iOS may have suspended the context since the last.
      void resumeAudioContext(audioContext)
      await prepareInstrumentsForCode(patternCode)
      latestEvaluationError = null
      volumeControl.attach()
      await evaluateFunction(patternCode)
      return latestEvaluationError === null
        ? { success: true }
        : { success: false, errorMessage: describeError(latestEvaluationError) }
    },
    stopPlayback: async (): Promise<void> => {
      await stopFunction()
    },
    ...createSchedulerControls(() => replScheduler),
    readPosition: () => readSchedulerPosition(replScheduler),
    setVolume: volumeControl.setVolume,
    muteSounds: soundMute.muteSounds,
    measureLoop: (): number | null =>
      latestPattern === null
        ? null
        : findLoopBars(readOpeningHaps(latestPattern, SONG_SCAN_CYCLES), STRUDEL_MAX_SONG_CYCLES),
    measureLanes: (cycleCount: number) =>
      latestPattern === null
        ? []
        : groupHapsIntoLanes(readOpeningHaps(latestPattern, cycleCount), latestCode),
    checkCode: createCodeChecker(evaluateForExport, readOpeningHaps, engine.audioModule),
    readSongSounds: createSongSoundReader(evaluateForExport, readOpeningHaps),
    measureRepetition: async (patternCode: string): Promise<number | null> =>
      findPatternRepetition(
        readOpeningHaps(await evaluateForExport(patternCode), SONG_SCAN_CYCLES),
        STRUDEL_MAX_SONG_CYCLES
      ),
    renderToWavBytes: (patternCode: string, exportOptions: StrudelExportOptions) =>
      renderWavBytes(
        () => evaluateForExport(patternCode),
        (pattern) =>
          renderStrudelPatternToWav(
            engine.audioModule,
            pattern,
            readCyclesPerSecond(replScheduler),
            exportOptions
          )
      ),
    renderToMidiBytes: (patternCode, exportOptions) =>
      renderMidiBytes(
        () => evaluateForExport(patternCode),
        () => readCyclesPerSecond(replScheduler),
        exportOptions
      ),
    renderToWav: exportAs('wav', (...renderArguments) =>
      renderStrudelPatternToWav(engine.audioModule, ...renderArguments)
    ),
    renderToMp3: exportAs('mp3', (...renderArguments) =>
      renderStrudelPatternToMp3(engine.audioModule, ...renderArguments)
    ),
    renderToMidi: exportAs('midi', writeMidiFile)
  }
}

// Superdough fetches a sample after it has been given a start time and then drops the hap if that
// time has passed ("skip hap: still loading"), so a sample's first preview was silent. Playing it
// once at zero gain fills the cache, and the audible note is scheduled after that.
const loadedPreviewSounds = new Set<string>()

const loadPreviewSound = async (
  webaudioModule: Record<string, unknown>,
  soundValue: Record<string, unknown>
): Promise<void> => {
  // A pitched sound keeps one file per sampled note, so each note is loaded on its own.
  const soundName = [soundValue.bank, soundValue.s, soundValue.note, soundValue.n].join(':')
  if (loadedPreviewSounds.has(soundName)) {
    return
  }
  const silentStart =
    readAudioTime(requireCallable(webaudioModule.getAudioContext)()) +
    STRUDEL_SOUND_PREVIEW_LEAD_SECONDS
  await requireCallable(webaudioModule.superdough)(
    { ...soundValue, gain: 0 },
    silentStart,
    STRUDEL_SOUND_PREVIEW_SECONDS
  )
  loadedPreviewSounds.add(soundName)
}

const assertAudioRunning = async (audioContext: unknown): Promise<void> => {
  await resumeAudioContext(audioContext)
  if (!isRecordModule(audioContext) || audioContext.state !== 'running') {
    throw new Error('The browser has not allowed audio yet. Click again to hear it.')
  }
}

/**
 * Gets the engine ready to play a preview. Unlocks the page's audio first, synchronously inside
 * the click, for the same iOS reason Play does, then waits for every sound to be registered.
 * @returns the engine module
 * @throws {Error} when the browser keeps the audio context suspended, so the preview would be silent
 */
const prepareStrudelPreview = async (): Promise<Record<string, unknown>> => {
  const gestureAudioContext = unlockPageAudioContext()
  const webaudioModule = requireRecordModule(await import('@strudel/webaudio'))
  if (gestureAudioContext !== null) {
    requireCallable(webaudioModule.setAudioContext)(gestureAudioContext)
  }
  await requireCallable(webaudioModule.initAudio)()
  await loadStrudelSoundLibrary()
  await assertAudioRunning(requireCallable(webaudioModule.getAudioContext)())
  return webaudioModule
}

const readPreviewStartTime = (webaudioModule: Record<string, unknown>): number =>
  readAudioTime(requireCallable(webaudioModule.getAudioContext)()) +
  STRUDEL_SOUND_PREVIEW_LEAD_SECONDS

const readSampleSelector = (selector: string | undefined): number | string | undefined => {
  if (selector === undefined || selector === '') {
    return undefined
  }
  return Number.isNaN(Number(selector)) ? selector : Number(selector)
}

/**
 * The value superdough plays for one picked sound. Strudel's own `s` control splits `name:2` into
 * the sound and its sample selector, but superdough takes the two apart, so it is split here.
 * @param soundName - a registered sound, with an optional sample index or technique such as "chainsaw:1" or "chainsaw:mute"
 * @param soundType - its registration type; synths and soundfonts are given a note to play
 * @returns the sound, its index when there is one, a note when the type needs one, and a clip
 */
export const readPreviewSoundValue = (
  soundName: string,
  soundType: string
): Record<string, unknown> => {
  const [sampleName = soundName, sampleIndex] = soundName.split(':')
  const needsNote = soundType === 'synth' || soundType === 'soundfont'
  return {
    s: sampleName,
    n: readSampleSelector(sampleIndex),
    note: needsNote ? STRUDEL_SOUND_PREVIEW_NOTE : undefined,
    clip: 1
  }
}

const playSoundValue = async (
  webaudioModule: Record<string, unknown>,
  soundName: string,
  soundValue: Record<string, unknown>,
  durationSeconds: number
): Promise<void> => {
  // Quoted, since the scan finds a bare preset name only inside a pattern string.
  await prepareInstrumentsForCode(`s("${soundName}")`)
  await loadPreviewSound(webaudioModule, soundValue)
  await requireCallable(webaudioModule.superdough)(
    soundValue,
    readPreviewStartTime(webaudioModule),
    durationSeconds
  )
}

/**
 * Plays one sound on its own, as clicking a name in strudel.cc's sounds tab does.
 * @param soundName - a registered sound, such as "bd" or "gm_piano", with an optional ":index"
 * @param soundType - its registration type; synths and soundfonts are given a note to play
 * @throws {Error} when the browser keeps the audio context suspended, so the sound would be silent
 */
export const previewStrudelSound = async (soundName: string, soundType: string): Promise<void> => {
  const webaudioModule = await prepareStrudelPreview()
  await playSoundValue(
    webaudioModule,
    soundName,
    readPreviewSoundValue(soundName, soundType),
    STRUDEL_SOUND_PREVIEW_SECONDS
  )
}

/**
 * The value a sound is triggered with to hold one pitch until it is released.
 * @param soundName - a registered sound, with an optional sample index such as "bass:2"
 * @param midiNote - the pitch, where c4 is 60
 * @returns the sound, its index when there is one, the note, a clip and the longest hold
 */
export const readSoundNoteValue = (
  soundName: string,
  midiNote: number
): Record<string, unknown> => ({
  ...readPreviewSoundValue(soundName, 'synth'),
  note: midiNote,
  duration: BASS_SYNTH_HOLD_SECONDS
})

const soundNotes: { ready: Promise<Record<string, unknown>> | null } = { ready: null }

/**
 * Gets Strudel ready to play notes as they arrive, such as the Instrument tab's synth. Call it straight
 * from the click that starts them, since it unlocks the page's audio before anything is awaited.
 * @returns the engine module, loaded once for every note after it
 * @throws {Error} when the browser keeps the audio context suspended
 */
export const prepareStrudelSoundNotes = (): Promise<Record<string, unknown>> => {
  soundNotes.ready ??= prepareStrudelPreview().catch((error: unknown) => {
    soundNotes.ready = null
    throw error
  })
  return soundNotes.ready
}

// The editor's master volume sits on this node, so a held note follows it as songs do.
const readMasterOutput = (webaudioModule: Record<string, unknown>, audioContext: AudioContext) => {
  const controller = readAudioController(webaudioModule)
  const output = isRecordModule(controller) ? controller.output : undefined
  const destinationGain = isRecordModule(output) ? output.destinationGain : undefined
  return destinationGain instanceof AudioNode ? destinationGain : audioContext.destination
}

const readSoundHandle = (handle: unknown): { node: AudioNode; stop: (time: number) => void } => {
  const node = isRecordModule(handle) ? handle.node : undefined
  const stop = isRecordModule(handle) ? toCallable(handle.stop) : undefined
  if (!(node instanceof AudioNode)) {
    throw new Error('The sound gave nothing to play.')
  }
  return { node, stop: (time) => stop?.(time) }
}

/**
 * Starts one note on a Strudel sound now and holds it until released, for a note heard live.
 * The sound is triggered directly rather than through superdough, which keeps no hold of what it
 * plays and so could not end it with the string; a fade on its own gain ends it on any sound.
 * @param soundName - a registered sound, such as "gm_electric_bass_finger"
 * @param midiNote - the pitch, where c4 is 60
 * @param gain - the level, from 0
 * @returns the note, to release when the note heard ends
 * @throws {Error} when the browser keeps the audio context suspended or the sound is unknown
 */
export const startStrudelSoundNote = async (
  soundName: string,
  midiNote: number,
  gain: number
): Promise<{ release: () => void }> => {
  const webaudioModule = await prepareStrudelSoundNotes()
  // Quoted, since the scan finds a bare preset name only inside a pattern string.
  await prepareInstrumentsForCode(`s("${soundName}")`)
  const soundValue = readSoundNoteValue(soundName, midiNote)
  await loadPreviewSound(webaudioModule, soundValue)
  const audioContext = requireCallable(webaudioModule.getAudioContext)()
  if (!(audioContext instanceof AudioContext)) {
    throw new Error('Strudel has no audio context.')
  }
  const sound = requireCallable(webaudioModule.getSound)(soundValue.s)
  const trigger = requireCallable(isRecordModule(sound) ? sound.onTrigger : undefined)
  const noteGain = new GainNode(audioContext, { gain })
  noteGain.connect(readMasterOutput(webaudioModule, audioContext))
  const handle = readSoundHandle(
    await trigger(audioContext.currentTime + BASS_SYNTH_LEAD_SECONDS, soundValue, () =>
      noteGain.disconnect()
    )
  )
  handle.node.connect(noteGain)
  return {
    release: () => {
      const releaseTime = audioContext.currentTime
      noteGain.gain.setTargetAtTime(0, releaseTime, BASS_SYNTH_RELEASE_SECONDS)
      handle.stop(releaseTime + BASS_SYNTH_RELEASE_SECONDS * BASS_SYNTH_RELEASE_SPAN)
    }
  }
}

const SILENT_PLAYBACK_HOOKS: StrudelPlaybackHooks = {
  onEvaluated: () => undefined,
  onFrame: () => undefined,
  onStopped: () => undefined,
  getDrawContext: () => null
}

const silentPlayback: { loading: Promise<StrudelPlayback> | null } = { loading: null }

const loadSilentPlayback = (): Promise<StrudelPlayback> => {
  silentPlayback.loading ??= loadDefaultStrudelPlayback(SILENT_PLAYBACK_HOOKS).catch(
    (error: unknown) => {
      silentPlayback.loading = null
      throw error
    }
  )
  return silentPlayback.loading
}

/**
 * Renders code offline to a WAV file, outside the editor's own playback, so the Synth tab
 * can make a preview without touching what is in the code editor.
 * @param patternCode - Strudel code that sets its own tempo and plays one cycle
 * @returns the WAV file
 * @throws {Error} when the code does not render
 */
export const renderStrudelCodeToWav = async (patternCode: string): Promise<ArrayBuffer> => {
  await prepareInstrumentsForCode(patternCode)
  const playback = await loadSilentPlayback()
  const result = await playback.renderToWavBytes(patternCode, EXPORT_DEFAULT_OPTIONS)
  if (!result.success || result.file === undefined) {
    throw new Error(result.errorMessage ?? 'The code did not render.')
  }
  return result.file
}

// One playback and one scheduler serve both, and Strudel keeps tempo and the scheduler in module
// globals that a second playback would rebind, so notes cannot get a playback of their own. A
// live play goes first instead, and a notes render in the way steps aside and starts over.
const runSongWorkInTurn = createRenderQueue()

// The engine keeps the tempo the last song set, so a song that sets none starts from Strudel's
// own; a song that sets one still overrides it further down.
const fromDefaultTempo = (songCode: string): string => `setcps(${DEFAULT_CPS})\n${songCode}`

/**
 * Writes a whole song's notes to MIDI without playing a sound, so a game can chart it. It renders
 * notes only, never audio, which takes a fraction of a second where a recording took minutes.
 * @param songCode - Strudel code for the song
 * Yields to a live play: a render still waiting lets it go first, and one running stops at its next
 * step and starts over once the song is playing.
 * @returns the MIDI file of one full play of the song, and the tempo the song set
 * @throws {Error} when the code does not evaluate
 */
export const renderStrudelCodeToNotes = (
  songCode: string
): Promise<{ midi: ArrayBuffer; cyclesPerSecond: number }> =>
  runSongWorkInTurn(async (signal) => {
    const patternCode = fromDefaultTempo(songCode)
    await prepareInstrumentsForCode(patternCode)
    const playback = await loadSilentPlayback()
    signal.throwIfAborted()
    const cycles = (await playback.measureRepetition(patternCode)) ?? STRUDEL_MAX_SONG_CYCLES
    signal.throwIfAborted()
    const midi = await playback.renderToMidiBytes(patternCode, {
      ...EXPORT_DEFAULT_OPTIONS,
      format: 'midi',
      endCycle: cycles
    })
    signal.throwIfAborted()
    if (!midi.success || midi.file === undefined) {
      throw new Error(midi.errorMessage ?? 'The code did not render.')
    }
    return { midi: midi.file, cyclesPerSecond: playback.readPosition().cyclesPerSecond }
  })

/**
 * Fetches every recording a song plays before it starts. Superdough drops a note whose file is
 * still downloading, so on a slow connection a song started cold plays silent for a long while.
 * Call it after a tap, which the audio engine needs. A file that cannot be fetched is skipped.
 * @param songCode - Strudel code for the song
 * @param onProgress - told how many of the song's recordings are in, from none to all
 * @throws {Error} when the code does not evaluate
 */
export const preloadStrudelSong = async (
  songCode: string,
  onProgress: (loadedCount: number, totalCount: number) => void = () => undefined
): Promise<void> => {
  const soundValues = await runSongWorkInTurn(async (signal) => {
    const patternCode = fromDefaultTempo(songCode)
    await prepareInstrumentsForCode(patternCode)
    const playback = await loadSilentPlayback()
    signal.throwIfAborted()
    return playback.readSongSounds(patternCode)
  })
  const webaudioModule = requireRecordModule(await import('@strudel/webaudio'))
  const progress = { loadedCount: 0 }
  onProgress(0, soundValues.length)
  await Promise.all(
    soundValues.map(async (soundValue) => {
      await loadPreviewSound(webaudioModule, soundValue).catch(() => undefined)
      progress.loadedCount += 1
      onProgress(progress.loadedCount, soundValues.length)
    })
  )
}

/**
 * Starts a song playing live, the way the editor's Play does, and reports how far in it is.
 * @param songCode - Strudel code that sets its own tempo
 * @param options - `mutedSounds`: sounds to leave unheard, named as the song's MIDI tracks
 * @returns where the song is, or null until it plays, and a function that stops it
 * @throws {Error} when the code does not evaluate
 */
export const playStrudelSong = (
  songCode: string,
  { mutedSounds = [] }: { mutedSounds?: string[] } = {}
): Promise<StrudelLiveSong> =>
  runSongWorkInTurn(
    async () => {
      const patternCode = fromDefaultTempo(songCode)
      await prepareInstrumentsForCode(patternCode)
      const playback = await loadSilentPlayback()
      playback.muteSounds(mutedSounds)
      const result = await playback.evaluateCode(patternCode)
      if (!result.success) throw new Error(result.errorMessage ?? 'The song did not play.')
      return {
        readPosition: playback.readPosition,
        stop: playback.stopPlayback,
        pause: playback.pausePlayback,
        resume: playback.resumePlayback
      }
    },
    { urgent: true }
  )

/**
 * Plays a rendered WAV once on the page's audio and hands back a way to stop it. One buffer,
 * unlike sounds scheduled one by one, can be stopped at any moment. The audio is unlocked
 * before anything is awaited, so call it straight from the click.
 * @param loadWav - gives the file to play, rendering it if needed
 * @param onEnded - called once when it finishes or is stopped
 * @returns a function that stops it
 * @throws {Error} when the browser keeps the audio context suspended, so it would be silent
 */
export const playStrudelWavPreview = async (
  loadWav: () => Promise<ArrayBuffer>,
  onEnded: () => void
): Promise<() => void> => {
  const audioContext = unlockPageAudioContext()
  if (audioContext === null) {
    throw new Error('This browser has no Web Audio.')
  }
  const wav = await loadWav()
  await assertAudioRunning(audioContext)
  // decodeAudioData detaches the buffer it is given, and the caller keeps its copy for later.
  const audioBuffer = await audioContext.decodeAudioData(structuredClone(wav))
  const source = audioContext.createBufferSource()
  source.buffer = audioBuffer
  source.connect(audioContext.destination)
  source.addEventListener('ended', onEnded, { once: true })
  source.start()
  return () => source.stop()
}
