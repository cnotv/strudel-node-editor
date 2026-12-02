import { beforeEach, describe, expect, it, vi } from 'vitest'

const engine = vi.hoisted(() => ({
  calls: [] as string[],
  holdFirstExport: null as Promise<void> | null,
  schedulerCalls: [] as string[],
  heard: [] as string[],
  output: undefined as ((hap: unknown) => unknown) | undefined
}))

vi.mock('./instruments/useInstruments', () => ({
  useInstruments: () => ({ ensureRenderedForCode: async () => undefined })
}))
vi.mock('./strudelSoundLibrary', () => ({ loadStrudelSoundLibrary: async () => undefined }))
vi.mock('@strudel/mini', () => ({}))
vi.mock('@strudel/tonal', () => ({}))
vi.mock('@strudel/midi/midi.mjs', () => ({}))
vi.mock('@strudel/codemirror', () => ({ slider: () => undefined, sliderWithID: () => undefined }))
vi.mock('@strudel/transpiler', () => ({ transpiler: () => undefined }))
vi.mock('@strudel/draw', () => ({
  cleanupDraw: () => undefined,
  Drawer: function Drawer() {
    return { setDrawTime: () => undefined, invalidate: () => undefined }
  }
}))
vi.mock('@strudel/webaudio', () => ({
  initAudio: async () => undefined,
  getAudioContext: () => ({ currentTime: 0 }),
  setAudioContext: () => undefined,
  webaudioOutput: (hap: { value: { s: string } }) => engine.heard.push(hap.value.s),
  getSuperdoughAudioController: () => undefined
}))
vi.mock('@strudel/core', () => ({
  evalScope: async () => undefined,
  repl: ({ defaultOutput }: { defaultOutput: (hap: unknown) => unknown }) => ({
    ...((engine.output = defaultOutput) && {}),
    scheduler: {
      cps: 0.5,
      now: () => 0,
      pause: () => engine.schedulerCalls.push('pause'),
      start: async () => {
        engine.schedulerCalls.push('start')
      }
    },
    stop: async () => undefined,
    evaluate: async (code: string, autostart?: boolean) => {
      const kind = autostart === false ? 'export' : 'live'
      engine.calls.push(`${kind} ${code.split('\n').at(-1)}`)
      if (kind === 'export' && engine.holdFirstExport !== null) {
        const hold = engine.holdFirstExport
        engine.holdFirstExport = null
        await hold
      }
      return { queryArc: () => [] }
    }
  })
}))

const createGate = () => {
  const gate: { open: () => void } = { open: () => undefined }
  const promise = new Promise<void>((resolve) => {
    gate.open = resolve
  })
  return { promise, resolve: () => gate.open() }
}

describe('playStrudelSong and renderStrudelCodeToNotes', () => {
  beforeEach(() => {
    engine.calls.length = 0
    engine.holdFirstExport = null
    engine.schedulerCalls.length = 0
  })

  it.each([
    { mutedSounds: ['gm_electric_bass_finger'], heard: ['bd'] },
    { mutedSounds: undefined, heard: ['gm_electric_bass_finger', 'bd'] }
  ])(
    'leaves the muted sounds of a live song unheard: $mutedSounds',
    async ({ mutedSounds, heard }) => {
      // Arrange
      const { playStrudelSong } = await import('./strudelPlayback')
      await playStrudelSong('live', { mutedSounds })
      engine.heard.length = 0

      // Act
      engine.output?.({ value: { s: 'gm_electric_bass_finger' } })
      engine.output?.({ value: { s: 'bd' } })

      // Assert
      expect(engine.heard).toEqual(heard)
    }
  )

  it('holds a live song where it is and carries on from there', async () => {
    // Arrange
    const { playStrudelSong } = await import('./strudelPlayback')
    const song = await playStrudelSong('live')

    // Act
    song.pause()
    await song.resume()

    // Assert
    expect(engine.schedulerCalls).toEqual(['pause', 'start'])
  })

  it('plays a song before the note renders waiting behind a render that is running', async () => {
    // Arrange
    const { playStrudelSong, renderStrudelCodeToNotes } = await import('./strudelPlayback')
    await renderStrudelCodeToNotes('warmup')
    engine.calls.length = 0
    const releaseRender = createGate()
    engine.holdFirstExport = releaseRender.promise

    // Act
    const running = renderStrudelCodeToNotes('first')
    const waiting = renderStrudelCodeToNotes('second')
    await vi.waitFor(() => expect(engine.calls).toHaveLength(1))
    const playing = playStrudelSong('live')
    releaseRender.resolve()
    await Promise.all([running, waiting, playing])

    // Assert
    expect(engine.calls.filter((call) => call.startsWith('live'))).toEqual(['live live'])
    expect(engine.calls.indexOf('live live')).toBeLessThan(engine.calls.indexOf('export second'))
    expect(engine.calls.at(-1)).toBe('export second')
  })

  it('renders the notes again after the song, with the tempo the render read', async () => {
    // Arrange
    const { playStrudelSong, renderStrudelCodeToNotes } = await import('./strudelPlayback')
    const releaseRender = createGate()
    engine.holdFirstExport = releaseRender.promise

    // Act
    const rendering = renderStrudelCodeToNotes('chart')
    await vi.waitFor(() => expect(engine.calls).toHaveLength(1))
    const playing = playStrudelSong('live')
    releaseRender.resolve()
    const [rendered] = await Promise.all([rendering, playing])

    // Assert
    expect(engine.calls).toEqual(['export chart', 'live live', 'export chart', 'export chart'])
    expect(rendered.cyclesPerSecond).toBe(0.5)
  })
})
