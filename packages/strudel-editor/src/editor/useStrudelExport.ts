import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import { STRUDEL_AI_CHECK_CYCLES } from './ai/config'
import { describeCodeProblem } from './ai/songCheck'
import { debounce } from '../utils/lodash'
import {
  STRUDEL_EXPORT_CANCELLED_MESSAGE,
  STRUDEL_EXPORT_MEASURE_DELAY_MS,
  STRUDEL_MAX_SONG_CYCLES
} from './config'
import type {
  StrudelEditorStatus,
  StrudelExportOptions,
  StrudelExportStatus,
  StrudelPlayback,
  StrudelTabId
} from './types'

type StrudelExportHooks = {
  loadPlayback: () => Promise<StrudelPlayback>
  patternCode: Ref<string>
  /** Rendering stops whatever was playing, so the editor's play state has to follow. */
  editorStatus: Ref<StrudelEditorStatus>
  appendLog: (message: string, level?: 'info' | 'warn' | 'error') => void
  /** The cycle count follows the code on screen only while the export section is showing. */
  activeTab: Ref<StrudelTabId | null>
}

/**
 * The WAV and MIDI export: renders the code on screen offline through the playback engine and reports
 * how it went.
 * @param hooks - the playback, the code and play state it works on, and the log
 * While the export section is open and nothing plays, it measures how long the code lasts so the
 * cycle count can cover the whole song.
 * @returns the export status, its error, and the action that starts it
 */
export const useStrudelExport = (
  hooks: StrudelExportHooks
): {
  exportStatus: Ref<StrudelExportStatus>
  exportError: Ref<string>
  exportPattern: (exportOptions: StrudelExportOptions) => Promise<void>
  /** Stops the file from being downloaded once it renders; the render itself runs to its end. */
  cancelExport: () => void
  repetitionCycles: Ref<number | null>
  measureRepetition: () => Promise<void>
  checkCode: (code: string) => Promise<string>
  isExportOpen: Ref<boolean>
} => {
  const isExportOpen = ref(false)
  const exportStatus = ref<StrudelExportStatus>('idle')
  const exportError = ref('')
  const repetitionCycles = ref<number | null>(null)
  let exportController: AbortController | null = null

  const fail = (message: string): void => {
    exportStatus.value = 'error'
    exportError.value = message
    hooks.appendLog(message, 'error')
  }

  // The code is the file, so nothing is rendered and playback carries on.
  const exportCode = async (fileName: string): Promise<void> => {
    const { downloadExportFile } = await import('./strudelOfflineRender')
    downloadExportFile(new TextEncoder().encode(hooks.patternCode.value), fileName, 'strudel')
    exportStatus.value = 'done'
    hooks.appendLog('Exported Strudel file')
  }

  const exportPattern = async (exportOptions: StrudelExportOptions): Promise<void> => {
    if (exportOptions.format === 'strudel') {
      await exportCode(exportOptions.fileName)
      return
    }
    exportStatus.value = 'rendering'
    exportError.value = ''
    const controller = new AbortController()
    exportController = controller
    hooks.appendLog(`Exporting cycles ${exportOptions.startCycle} to ${exportOptions.endCycle}...`)
    try {
      const playback = await hooks.loadPlayback()
      const render = {
        wav: playback.renderToWav,
        mp3: playback.renderToMp3,
        midi: playback.renderToMidi
      }[exportOptions.format]
      const result = await render(hooks.patternCode.value, exportOptions, controller.signal)
      hooks.editorStatus.value = 'idle'
      if (controller.signal.aborted) {
        exportStatus.value = 'idle'
        hooks.appendLog(STRUDEL_EXPORT_CANCELLED_MESSAGE)
        return
      }
      if (!result.success) {
        fail(result.errorMessage ?? 'Pattern failed to evaluate')
        return
      }
      exportStatus.value = 'done'
      hooks.appendLog(`Exported ${exportOptions.format.toUpperCase()} file`)
    } catch (error) {
      if (controller.signal.aborted) {
        exportStatus.value = 'idle'
        return
      }
      fail(error instanceof Error ? error.message : 'Export failed')
    }
  }

  const cancelExport = (): void => exportController?.abort()

  const describeRepetition = (cycles: number | null): string =>
    cycles === null
      ? `No repeat within ${STRUDEL_MAX_SONG_CYCLES} cycles`
      : `One repetition: ${cycles} ${cycles === 1 ? 'cycle' : 'cycles'}`

  const checkCode = async (code: string): Promise<string> =>
    describeCodeProblem(await (await hooks.loadPlayback()).checkCode(code, STRUDEL_AI_CHECK_CYCLES))

  const measureRepetition = async (): Promise<void> => {
    exportError.value = ''
    try {
      const playback = await hooks.loadPlayback()
      repetitionCycles.value = await playback.measureRepetition(hooks.patternCode.value)
      hooks.editorStatus.value = 'idle'
      hooks.appendLog(describeRepetition(repetitionCycles.value))
    } catch (error) {
      hooks.editorStatus.value = 'idle'
      fail(error instanceof Error ? error.message : 'Pattern failed to evaluate')
    }
  }

  // Measuring evaluates the code, which would cut off whatever is playing, so a playing song is
  // read from the pattern that was already evaluated, and a quiet one is measured by evaluating.
  const measureQuietly = debounce(async (): Promise<void> => {
    const isExportShowing = hooks.activeTab.value === 'songs' && isExportOpen.value
    if (!isExportShowing) {
      return
    }
    try {
      const playback = await hooks.loadPlayback()
      repetitionCycles.value =
        hooks.editorStatus.value === 'playing'
          ? playback.measureLoop()
          : await playback.measureRepetition(hooks.patternCode.value)
    } catch {
      // Code half way through an edit does not evaluate; Play reports why.
    }
  }, STRUDEL_EXPORT_MEASURE_DELAY_MS)

  watch(
    [hooks.activeTab, isExportOpen, hooks.patternCode, hooks.editorStatus],
    ([, , code], [, , previousCode]) => {
      // A length measured for the old code says nothing about the new one.
      if (code !== previousCode) {
        repetitionCycles.value = null
      }
      void measureQuietly()
    }
  )

  return {
    exportStatus,
    exportError,
    exportPattern,
    cancelExport,
    repetitionCycles,
    measureRepetition,
    checkCode,
    isExportOpen
  }
}
