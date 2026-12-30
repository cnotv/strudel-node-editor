import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { DEFAULT_CPS, STRUDEL_MAX_SONG_CYCLES } from '../config'
import type { StrudelEditorStatus, StrudelPlayback } from '../types'
import { useStrudelTimeline } from './useStrudelTimeline'

const buildPlayback = (cycle = 0, loopBars: number | null = 4): StrudelPlayback => ({
  evaluateCode: vi.fn(async () => ({ success: true })),
  stopPlayback: vi.fn(async () => {}),
  renderToWav: vi.fn(async () => ({ success: true })),
  renderToWavBytes: vi.fn(async () => ({ success: true })),
  renderToMidi: vi.fn(async () => ({ success: true })),
  measureRepetition: vi.fn(async () => 1),
  readPosition: vi.fn(() => ({ cycle, cyclesPerSecond: 0.75 })),
  seekToCycle: vi.fn(),
  measureLoop: vi.fn(() => loopBars),
  measureLanes: vi.fn(() => []),
  setVolume: vi.fn()
})

const buildTimeline = (
  playback: StrudelPlayback | null,
  status: StrudelEditorStatus = 'idle',
  hasNextSong: () => boolean = () => false
) => {
  const editorStatus = ref<StrudelEditorStatus>(status)
  const frameCallbacks: (() => void)[] = []
  const onSongEnd = vi.fn()
  const timeline = useStrudelTimeline({
    editorStatus,
    onSongEnd,
    hasNextSong,
    getPlayback: () => playback,
    requestFrame: (callback) => frameCallbacks.push(callback),
    cancelFrame: vi.fn()
  })
  const runFrame = (): void => frameCallbacks.shift()?.()
  return { editorStatus, timeline, runFrame, onSongEnd }
}

describe('useStrudelTimeline', () => {
  it('opens at the first bar over the longest song, before any loop is measured', () => {
    // Act
    const { timeline } = buildTimeline(null)

    // Assert
    expect(timeline.startCycle.value).toBe(0)
    expect(timeline.playheadCycle.value).toBe(0)
    expect(timeline.loopMeasured.value).toBe(false)
    expect(timeline.timelineBars.value).toBe(STRUDEL_MAX_SONG_CYCLES)
    expect(timeline.cyclesPerSecond.value).toBe(DEFAULT_CPS)
  })

  it('moves where the next Play starts when seeking while stopped', () => {
    // Arrange
    const playback = buildPlayback()
    const { timeline } = buildTimeline(playback)

    // Act
    timeline.seekToCycle(2.5)

    // Assert
    expect(timeline.startCycle.value).toBe(2.5)
    expect(timeline.playheadCycle.value).toBe(2.5)
    expect(playback.seekToCycle).not.toHaveBeenCalled()
  })

  it('reads the lanes over the whole song when a pattern is measured', () => {
    // Arrange
    const playback = buildPlayback()
    const lanes = [{ name: 'bd', sound: 'bd', notes: [{ beginCycle: 0, durationCycles: 0.25 }] }]
    vi.mocked(playback.measureLanes).mockReturnValue(lanes)
    const { timeline } = buildTimeline(playback)

    // Act
    timeline.measurePlayedPattern()

    // Assert
    expect(playback.measureLanes).toHaveBeenCalledWith(timeline.timelineBars.value)
    expect(timeline.lanes.value).toEqual(lanes)
  })

  it('moves the playing scheduler when seeking while playing', () => {
    // Arrange
    const playback = buildPlayback()
    const { timeline } = buildTimeline(playback, 'playing')

    // Act
    timeline.seekToCycle(3)

    // Assert
    expect(playback.seekToCycle).toHaveBeenCalledWith(3)
    expect(timeline.playheadCycle.value).toBe(3)
  })

  it.each([
    ['stopped, so Play starts at the picked cycle', 'idle' as const, [[1.5]]],
    ['playing, so an Update keeps the current position', 'playing' as const, []]
  ])('applies the start cycle when %s', (_, status, expectedCalls) => {
    // Arrange
    const playback = buildPlayback()
    const { timeline } = buildTimeline(playback, status)
    timeline.seekToCycle(1.5)
    vi.mocked(playback.seekToCycle).mockClear()

    // Act
    timeline.applyStartCycle()

    // Assert
    expect(vi.mocked(playback.seekToCycle).mock.calls).toEqual(expectedCalls)
  })

  it('reads the loop and the tempo of the pattern that started playing', () => {
    // Arrange
    const playback = buildPlayback(0, 3)
    const { timeline } = buildTimeline(playback, 'playing')

    // Act
    timeline.measurePlayedPattern()

    // Assert
    expect(timeline.loopMeasured.value).toBe(true)
    expect(timeline.loopBars.value).toBe(3)
    expect(timeline.timelineBars.value).toBe(3)
    expect(timeline.cyclesPerSecond.value).toBe(0.75)
  })

  it('keeps the longest window when the pattern does not repeat inside it', () => {
    // Arrange
    const playback = buildPlayback(0, null)
    const { timeline } = buildTimeline(playback, 'playing')

    // Act
    timeline.measurePlayedPattern()

    // Assert
    expect(timeline.loopMeasured.value).toBe(true)
    expect(timeline.loopBars.value).toBeNull()
    expect(timeline.timelineBars.value).toBe(STRUDEL_MAX_SONG_CYCLES)
  })

  it('follows playback each frame, wrapped into the loop', async () => {
    // Arrange
    const playback = buildPlayback(9.5, 4)
    const { timeline, editorStatus, runFrame } = buildTimeline(playback)
    editorStatus.value = 'playing'
    timeline.measurePlayedPattern()
    await nextTick()

    // Act
    runFrame()

    // Assert
    expect(timeline.playheadCycle.value).toBe(1.5)
  })

  it('holds the playing position as the start, so a pause resumes where it left off', () => {
    // Arrange
    const playback = buildPlayback(6.5, 4)
    const { timeline } = buildTimeline(playback, 'playing')
    timeline.measurePlayedPattern()

    // Act
    timeline.holdPlayingPosition()

    // Assert
    expect(timeline.startCycle.value).toBe(6.5)
    expect(timeline.playheadCycle.value).toBe(2.5)
  })

  it('returns the playhead to the start cycle when playback stops', async () => {
    // Arrange
    const playback = buildPlayback(2.25, 4)
    const { timeline, editorStatus, runFrame } = buildTimeline(playback)
    timeline.seekToCycle(1)
    editorStatus.value = 'playing'
    await nextTick()
    runFrame()

    // Act
    editorStatus.value = 'idle'
    await nextTick()

    // Assert
    expect(timeline.playheadCycle.value).toBe(1)
  })

  it('seeks a cycle that sits in a later section of a long song', () => {
    // Arrange
    const playback = buildPlayback(0, null)
    const { timeline } = buildTimeline(playback, 'playing')

    // Act
    timeline.seekToCycle(40.25)

    // Assert
    expect(playback.seekToCycle).toHaveBeenCalledWith(40.25)
    expect(timeline.playheadCycle.value).toBe(40.25)
  })

  it('rewinds the start and the playhead to the first cycle', () => {
    // Arrange
    const { timeline } = buildTimeline(buildPlayback())
    timeline.seekToCycle(3)

    // Act
    timeline.rewind()

    // Assert
    expect(timeline.startCycle.value).toBe(0)
    expect(timeline.playheadCycle.value).toBe(0)
  })

  it('loops by default, wrapping the playhead past the end of the song', async () => {
    // Arrange
    const playback = buildPlayback(5, 4)
    const { timeline, editorStatus, runFrame, onSongEnd } = buildTimeline(playback)
    timeline.measurePlayedPattern()
    editorStatus.value = 'playing'
    await nextTick()

    // Act
    runFrame()

    // Assert
    expect(timeline.loopEnabled.value).toBe(true)
    expect(timeline.playheadCycle.value).toBe(1)
    expect(onSongEnd).not.toHaveBeenCalled()
  })

  it('reports the end of the song once when looping is off', async () => {
    // Arrange
    const playback = buildPlayback(4, 4)
    const { timeline, editorStatus, runFrame, onSongEnd } = buildTimeline(playback)
    timeline.measurePlayedPattern()
    timeline.loopEnabled.value = false
    editorStatus.value = 'playing'
    await nextTick()

    // Act
    runFrame()
    runFrame()

    // Assert
    expect(onSongEnd).toHaveBeenCalledTimes(1)
    expect(timeline.startCycle.value).toBe(0)
  })

  it('does not report the end of the song before it is reached', async () => {
    // Arrange
    const playback = buildPlayback(3.9, 4)
    const { timeline, editorStatus, runFrame, onSongEnd } = buildTimeline(playback)
    timeline.measurePlayedPattern()
    timeline.loopEnabled.value = false
    editorStatus.value = 'playing'
    await nextTick()

    // Act
    runFrame()

    // Assert
    expect(onSongEnd).not.toHaveBeenCalled()
    expect(timeline.playheadCycle.value).toBe(3.9)
  })

  it.each([
    { cycles: [1, 3.9], endings: 0 },
    { cycles: [3.9, 4.1, 4.2], endings: 1 },
    { cycles: [9, 9.5], endings: 0 }
  ])(
    'ends a looping song for the next queued one only when a pass finishes, at $cycles',
    async ({ cycles, endings }) => {
      // Arrange
      const playback = buildPlayback(0, 4)
      const { timeline, editorStatus, runFrame, onSongEnd } = buildTimeline(
        playback,
        'idle',
        () => true
      )
      timeline.measurePlayedPattern()
      editorStatus.value = 'playing'
      await nextTick()

      // Act
      cycles.forEach((cycle) => {
        vi.mocked(playback.readPosition).mockReturnValue({ cycle, cyclesPerSecond: 0.75 })
        runFrame()
      })

      // Assert
      expect(onSongEnd).toHaveBeenCalledTimes(endings)
    }
  )

  describe('loop region', () => {
    const playInRegion = async (cycle: number, loopBars = 8) => {
      const playback = buildPlayback(0, loopBars)
      const { timeline, editorStatus, runFrame } = buildTimeline(playback)
      timeline.measurePlayedPattern()
      timeline.setLoopRegion({ start: 2, end: 4 })
      editorStatus.value = 'playing'
      await nextTick()
      vi.mocked(playback.seekToCycle).mockClear()
      vi.mocked(playback.readPosition).mockReturnValue({ cycle, cyclesPerSecond: 0.75 })
      runFrame()
      return { playback, timeline }
    }

    it('moves where Play starts to the first bar of the region', () => {
      // Arrange
      const playback = buildPlayback(0, 8)
      const { timeline } = buildTimeline(playback)
      timeline.measurePlayedPattern()

      // Act
      timeline.setLoopRegion({ start: 2, end: 4 })

      // Assert
      expect(timeline.startCycle.value).toBe(2)
      expect(timeline.loopRegion.value).toEqual({ start: 2, end: 4 })
    })

    it('jumps back to the start of the region when playback passes its end', async () => {
      // Act
      const { playback } = await playInRegion(4.02)

      // Assert
      expect(playback.seekToCycle).toHaveBeenCalledWith(2)
    })

    it('leaves playback alone while it is inside the region', async () => {
      // Act
      const { playback } = await playInRegion(3.5)

      // Assert
      expect(playback.seekToCycle).not.toHaveBeenCalled()
    })

    it('brings playback in from outside the region', async () => {
      // Act
      const { playback } = await playInRegion(0.5)

      // Assert
      expect(playback.seekToCycle).toHaveBeenCalledWith(2)
    })

    it('plays the whole song once when looping is off, region or not', async () => {
      // Arrange
      const playback = buildPlayback(0, 8)
      const { timeline, editorStatus, runFrame } = buildTimeline(playback)
      timeline.measurePlayedPattern()
      timeline.setLoopRegion({ start: 2, end: 4 })
      timeline.loopEnabled.value = false
      editorStatus.value = 'playing'
      await nextTick()
      vi.mocked(playback.seekToCycle).mockClear()
      vi.mocked(playback.readPosition).mockReturnValue({ cycle: 5, cyclesPerSecond: 0.75 })

      // Act
      runFrame()

      // Assert
      expect(playback.seekToCycle).not.toHaveBeenCalled()
    })

    it('clears the region and loops the whole song again', () => {
      // Arrange
      const playback = buildPlayback(0, 8)
      const { timeline } = buildTimeline(playback)
      timeline.measurePlayedPattern()
      timeline.setLoopRegion({ start: 2, end: 4 })

      // Act
      timeline.setLoopRegion(null)

      // Assert
      expect(timeline.loopRegion.value).toBeNull()
    })

    it('drops a region that no longer fits a shorter song', async () => {
      // Arrange
      const playback = buildPlayback(0, 8)
      const { timeline } = buildTimeline(playback)
      timeline.measurePlayedPattern()
      timeline.setLoopRegion({ start: 5, end: 7 })

      // Act
      vi.mocked(playback.measureLoop).mockReturnValue(4)
      timeline.measurePlayedPattern()
      await nextTick()

      // Assert
      expect(timeline.loopRegion.value).toBeNull()
    })
  })
})
