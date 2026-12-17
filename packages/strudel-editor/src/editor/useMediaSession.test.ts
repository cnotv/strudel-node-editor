import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { useMediaSession } from './useMediaSession'

type Handler = (() => void) | null

const installMediaSession = () => {
  const handlers: Record<string, Handler> = {}
  const session = {
    metadata: null as { title: string } | null,
    playbackState: 'none',
    setActionHandler: vi.fn((action: string, handler: Handler) => {
      handlers[action] = handler
    })
  }
  Object.defineProperty(navigator, 'mediaSession', { value: session, configurable: true })
  vi.stubGlobal(
    'MediaMetadata',
    function MediaMetadataStub(this: { title: string }, init: { title: string }) {
      this.title = init.title
    }
  )
  return { handlers, session }
}

const setup = () => {
  const { handlers, session } = installMediaSession()
  const playing = ref(false)
  const title = ref('Dust and Diesel')
  const canSkip = ref(true)
  const actions = { onPlay: vi.fn(), onPause: vi.fn(), onStop: vi.fn(), onSkip: vi.fn() }
  const scope = effectScope()
  scope.run(() =>
    useMediaSession({
      isPlaying: () => playing.value,
      songTitle: () => title.value,
      canSkip: () => canSkip.value,
      ...actions
    })
  )
  return { handlers, session, playing, title, canSkip, actions, scope }
}

describe('useMediaSession', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('routes play, pause and stop from the OS to the editor', () => {
    // Arrange
    const { handlers, actions } = setup()

    // Act
    handlers.play?.()
    handlers.pause?.()
    handlers.stop?.()

    // Assert
    expect(actions.onPlay).toHaveBeenCalledOnce()
    expect(actions.onPause).toHaveBeenCalledOnce()
    expect(actions.onStop).toHaveBeenCalledOnce()
  })

  it('routes previous and next track to a skip in that direction', () => {
    // Arrange
    const { handlers, actions } = setup()

    // Act
    handlers.previoustrack?.()
    handlers.nexttrack?.()

    // Assert
    expect(actions.onSkip.mock.calls).toEqual([[-1], [1]])
  })

  it('drops previous and next while there is no other song', async () => {
    // Arrange
    const { handlers, canSkip } = setup()

    // Act
    canSkip.value = false
    await Promise.resolve()

    // Assert
    expect(handlers.previoustrack).toBeNull()
    expect(handlers.nexttrack).toBeNull()
  })

  it('shows the song and the playback state in the OS widget', async () => {
    // Arrange
    const { session, playing, title } = setup()

    // Act
    playing.value = true
    title.value = 'Uptown Strut'
    await Promise.resolve()

    // Assert
    expect(session.metadata?.title).toBe('Uptown Strut')
    expect(session.playbackState).toBe('playing')
  })

  it('releases every action when the editor goes away', () => {
    // Arrange
    const { handlers, scope } = setup()

    // Act
    scope.stop()

    // Assert
    expect(handlers.play).toBeNull()
    expect(handlers.nexttrack).toBeNull()
  })
})
