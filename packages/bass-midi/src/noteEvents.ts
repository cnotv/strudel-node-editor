import { NOTE_NAMES } from './config'
import type { BassNoteEvent, PairedNote, TimedDetectorEvent } from './types'

/**
 * Scientific pitch name of a MIDI note, sharps for accidentals.
 * @param midiNote MIDI note number, 28 for the low E of a bass.
 * @returns A name such as `E1`.
 */
export const midiToNoteName = (midiNote: number): string =>
  `${NOTE_NAMES[midiNote % NOTE_NAMES.length]}${Math.floor(midiNote / NOTE_NAMES.length) - 1}`

/**
 * One log line for a finished note.
 * @param note The note to describe.
 * @param noteLabel How to name the note, such as `E9 - C#2`; the plain note name by default.
 * @returns A line such as `12.345s  E9 - C#2 (37)  vel 0.72  dur 0.410s`.
 */
export const formatNoteLog = (note: BassNoteEvent, noteLabel = midiToNoteName(note.midi)): string =>
  `${note.time.toFixed(3)}s  ${noteLabel} (${note.midi})  vel ${note.velocity.toFixed(2)}  dur ${note.duration.toFixed(3)}s`

/**
 * Pairs each note off with the note on that opened it. The detector is monophonic, so at
 * most one note is open at a time.
 * @returns A function that takes each detector event in order and reports the note it starts or finishes.
 */
export const createNotePairer = (): ((event: TimedDetectorEvent) => PairedNote) => {
  let openNote: TimedDetectorEvent | undefined
  return (event) => {
    if (event.kind === 'on') {
      openNote = event
      return { noteOn: { midi: event.midi, velocity: event.velocity, time: event.time } }
    }
    if (!openNote || openNote.midi !== event.midi) return {}
    const noteOff = {
      midi: openNote.midi,
      velocity: openNote.velocity,
      time: openNote.time,
      duration: event.time - openNote.time
    }
    openNote = undefined
    return { noteOff }
  }
}
