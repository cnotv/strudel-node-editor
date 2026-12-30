import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { STRUDEL_EXPORT_CANCELLED_MESSAGE } from './config'
import { useStrudelExport } from './useStrudelExport'
import type {
  StrudelEditorStatus,
  StrudelExportOptions,
  StrudelPlayback,
  StrudelTabId
} from './types'

const wavOptions: StrudelExportOptions = {
  format: 'wav',
  fileName: 'song',
  startCycle: 0,
  endCycle: 4,
  sampleRate: 44100
}

const buildExport = (renderToWav: StrudelPlayback['renderToWav']) => {
  const appendLog = vi.fn()
  const playback = { renderToWav } as unknown as StrudelPlayback
  const state = useStrudelExport({
    loadPlayback: async () => playback,
    patternCode: ref('s("bd")'),
    editorStatus: ref<StrudelEditorStatus>('idle'),
    appendLog,
    activeTab: ref<StrudelTabId | null>(null)
  })
  return { ...state, appendLog }
}

describe('useStrudelExport', () => {
  it('hands the render a signal and finishes as done', async () => {
    // Arrange
    const renderToWav = vi.fn(async () => ({ success: true }))
    const { exportPattern, exportStatus } = buildExport(renderToWav)

    // Act
    await exportPattern(wavOptions)

    // Assert
    expect(renderToWav.mock.calls[0][2]).toBeInstanceOf(AbortSignal)
    expect(exportStatus.value).toBe('done')
  })

  it('goes back to idle, logging the cancel and not an error, when cancelled mid render', async () => {
    // Arrange
    let finishRender: () => void = () => undefined
    const renderToWav = vi.fn(
      () =>
        new Promise<{ success: boolean; errorMessage?: string }>((resolve) => {
          finishRender = () =>
            resolve({ success: false, errorMessage: STRUDEL_EXPORT_CANCELLED_MESSAGE })
        })
    )
    const { exportPattern, cancelExport, exportStatus, exportError, appendLog } =
      buildExport(renderToWav)
    const running = exportPattern(wavOptions)
    await vi.waitFor(() => expect(renderToWav).toHaveBeenCalled())

    // Act
    cancelExport()
    finishRender()
    await running

    // Assert
    expect(exportStatus.value).toBe('idle')
    expect(exportError.value).toBe('')
    expect(appendLog).toHaveBeenCalledWith(STRUDEL_EXPORT_CANCELLED_MESSAGE)
    expect(appendLog).not.toHaveBeenCalledWith(expect.anything(), 'error')
  })

  it('still reports a real failure as an error', async () => {
    // Arrange
    const renderToWav = vi.fn(async () => ({ success: false, errorMessage: 'bad pattern' }))
    const { exportPattern, exportStatus, exportError } = buildExport(renderToWav)

    // Act
    await exportPattern(wavOptions)

    // Assert
    expect(exportStatus.value).toBe('error')
    expect(exportError.value).toBe('bad pattern')
  })

  it('does nothing when there is nothing to cancel', () => {
    // Arrange
    const { cancelExport } = buildExport(vi.fn())

    // Act and assert
    expect(() => cancelExport()).not.toThrow()
  })
})
