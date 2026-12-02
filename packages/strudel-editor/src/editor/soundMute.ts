import { STRUDEL_UNNAMED_TRACK_NAME } from './config'
import { isRecordModule } from './strudelModules'

// Named as the MIDI export names its tracks, so a host can mute the track it charted.
const readTrackName = (hap: unknown): string => {
  const value = isRecordModule(hap) ? hap.value : undefined
  return isRecordModule(value) && typeof value.s === 'string' ? value.s : STRUDEL_UNNAMED_TRACK_NAME
}

/**
 * Leaves some sounds of a live song unheard, such as the bass a player plays in their place.
 * @returns a function that sets the muted sounds, and a wrapper for the live output that skips them
 */
export const createSoundMute = () => {
  let mutedSounds = new Set<string>()
  return {
    muteSounds: (soundNames: string[]): void => {
      mutedSounds = new Set(soundNames)
    },
    muteOutput:
      (output: (...outputArguments: unknown[]) => unknown) =>
      (hap: unknown, ...rest: unknown[]): unknown =>
        mutedSounds.has(readTrackName(hap)) ? undefined : output(hap, ...rest)
  }
}
