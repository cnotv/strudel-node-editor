import { TAP_EVENTS } from './config'
import { unlockAudio } from './unlockAudio'
import type { UnlockableAudioContext } from './unlockAudio'

/**
 * Unlocks an audio context on the next tap or key press anywhere on the page. A phone keeps a
 * context created without a tap suspended, so a host that starts listening or playing by itself
 * stays silent until a tap reaches the context. Resuming alone is not enough on older iOS, so
 * the tap runs the whole unlock that pressing Play does. It keeps listening, since a phone also
 * suspends a running context after an interruption, and stops once the context is closed.
 * @param audioContext - The context to keep running
 */
export const resumeOnTap = (audioContext: UnlockableAudioContext): void => {
  if (typeof window === 'undefined') return
  const resume = (): void => {
    if (audioContext.state === 'closed') {
      TAP_EVENTS.forEach((eventName) => window.removeEventListener(eventName, resume, true))
      return
    }
    if (audioContext.state !== 'running') unlockAudio(audioContext)
  }
  TAP_EVENTS.forEach((eventName) => window.addEventListener(eventName, resume, true))
}
