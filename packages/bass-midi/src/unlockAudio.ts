/** What unlocking needs of an audio context: its state, resume, and a silent sound to start. */
export type UnlockableAudioContext = Pick<
  AudioContext,
  'state' | 'resume' | 'createBuffer' | 'createBufferSource' | 'destination' | 'sampleRate'
>

/** A sample rate for the silent sound when a context reports none, as some old browsers do. */
const FALLBACK_SAMPLE_RATE = 22050

/**
 * Declares the page a player. iOS mutes Web Audio while the ring switch is on silent unless the
 * page does, and is safest told before its audio context is created. Safari 17 added this switch;
 * older browsers have no audioSession and keep the default.
 */
export const requestPlaybackAudioSession = (): void => {
  if (typeof navigator === 'undefined') return
  const audioSession: unknown = Reflect.get(navigator, 'audioSession')
  if (typeof audioSession === 'object' && audioSession !== null && 'type' in audioSession) {
    Reflect.set(audioSession, 'type', 'playback')
  }
}

// Starting a one-sample silent sound is what older iOS needs, beyond resume(), to unlock audio.
const playSilentSound = (audioContext: UnlockableAudioContext): void => {
  const source = audioContext.createBufferSource()
  Reflect.set(
    source,
    'buffer',
    audioContext.createBuffer(1, 1, audioContext.sampleRate || FALLBACK_SAMPLE_RATE)
  )
  source.connect(audioContext.destination)
  source.start(0)
}

/**
 * Unlocks an audio context the way a phone requires, so it must be called inside a tap: the
 * page is declared a player, the context resumed, and a silent sound started.
 * @param audioContext - The context to unlock
 */
export const unlockAudio = (audioContext: UnlockableAudioContext): void => {
  requestPlaybackAudioSession()
  void audioContext.resume()
  playSilentSound(audioContext)
}
