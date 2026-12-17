import { onScopeDispose, watchEffect } from 'vue'
import { STRUDEL_SILENT_AUDIO_URI } from './config'

type MediaAction = 'play' | 'pause' | 'stop' | 'previoustrack' | 'nexttrack'

type MediaSessionOptions = {
  isPlaying: () => boolean
  songTitle: () => string
  /** Previous and next are offered only while there is another song to go to. */
  canSkip: () => boolean
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  onSkip: (step: -1 | 1) => void
}

/**
 * Binds the browser Media Session, so keyboard media keys, headphone buttons, the lock screen
 * and the OS media widget drive the editor and show the song on screen.
 * @param options - what the editor shows and the actions the OS may trigger
 */
export const useMediaSession = (options: MediaSessionOptions): void => {
  const session = typeof navigator === 'undefined' ? undefined : navigator.mediaSession
  if (session === undefined) {
    return
  }
  const keepAlive = Object.assign(new Audio(STRUDEL_SILENT_AUDIO_URI), { loop: true })

  const actionHandlers: Record<'play' | 'pause' | 'stop', () => void> = {
    play: options.onPlay,
    pause: options.onPause,
    stop: options.onStop
  }
  // Unsupported actions throw in some browsers, and an unknown one is not worth a crash.
  const bind = (action: MediaAction, handler: (() => void) | null): void => {
    try {
      session.setActionHandler(action, handler)
    } catch {
      /* the browser lacks this action */
    }
  }
  Object.entries(actionHandlers).forEach(([action, handler]) =>
    bind(action as MediaAction, handler)
  )

  watchEffect(() => {
    const canSkip = options.canSkip()
    bind('previoustrack', canSkip ? () => options.onSkip(-1) : null)
    bind('nexttrack', canSkip ? () => options.onSkip(1) : null)
  })

  watchEffect(() => {
    const playing = options.isPlaying()
    session.metadata = new MediaMetadata({ title: options.songTitle(), artist: 'Strudel Editor' })
    session.playbackState = playing ? 'playing' : 'paused'
    void (playing ? keepAlive.play() : Promise.resolve(keepAlive.pause())).catch(() => undefined)
  })

  onScopeDispose(() => {
    keepAlive.pause()
    ;(['play', 'pause', 'stop', 'previoustrack', 'nexttrack'] as const).forEach((action) =>
      bind(action, null)
    )
    session.metadata = null
    session.playbackState = 'none'
  })
}
