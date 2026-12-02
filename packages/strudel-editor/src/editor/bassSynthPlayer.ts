import { prepareStrudelSoundNotes, startStrudelSoundNote } from './strudelPlayback'
import type { StrudelBassSynthPlayer, StrudelBassSynthPlayerOptions } from './types'

/**
 * Plays the notes heard from a bass on a Strudel sound, each from its note on to its note off.
 * One note sounds at a time, as on a bass string.
 * @param options - Reads the sound and the volume at each note, and is told of playback errors
 * @returns The player: unlock the audio from a click, then start and end notes
 */
export const createBassSynthPlayer = ({
  readSound,
  readVolume,
  onError
}: StrudelBassSynthPlayerOptions): StrudelBassSynthPlayer => {
  // The note may still be starting when it is released, so its promise is held.
  let heldNote: Promise<{ release: () => void } | null> = Promise.resolve(null)

  const release = (): void => {
    void heldNote.then((note) => note?.release())
    heldNote = Promise.resolve(null)
  }

  return {
    prepare: () => {
      if (readVolume() > 0) prepareStrudelSoundNotes().catch(onError)
    },
    noteOn: (midiNote, velocity) => {
      release()
      const volume = readVolume()
      if (volume === 0) return
      heldNote = startStrudelSoundNote(readSound(), midiNote, volume * velocity).catch(
        (error: unknown) => {
          onError(error)
          return null
        }
      )
    },
    noteOff: release
  }
}
