import {
  BASS_SYNTH_ATTACK_SECONDS,
  BASS_SYNTH_FILTER_HZ,
  BASS_SYNTH_FILTER_Q,
  BASS_SYNTH_LEVEL,
  BASS_SYNTH_RELEASE_SECONDS,
  BASS_SYNTH_RELEASE_SPAN,
  BASS_SYNTH_WAVEFORM
} from './config'
import { midiToFrequency } from './tuner'
import type { BassSynth } from './types'

const startVoice = (
  audioContext: BaseAudioContext,
  destination: AudioNode,
  midiNote: number,
  velocity: number
) => {
  const startTime = audioContext.currentTime
  const oscillator = new OscillatorNode(audioContext, {
    type: BASS_SYNTH_WAVEFORM,
    frequency: midiToFrequency(midiNote)
  })
  const filter = new BiquadFilterNode(audioContext, {
    type: 'lowpass',
    frequency: BASS_SYNTH_FILTER_HZ,
    Q: BASS_SYNTH_FILTER_Q
  })
  const envelope = new GainNode(audioContext, { gain: 0 })
  envelope.gain.setValueAtTime(0, startTime)
  envelope.gain.linearRampToValueAtTime(
    velocity * BASS_SYNTH_LEVEL,
    startTime + BASS_SYNTH_ATTACK_SECONDS
  )
  oscillator.connect(filter).connect(envelope).connect(destination)
  oscillator.start(startTime)
  return { oscillator, envelope }
}

/**
 * A one-voice bass synth that plays the notes the detector hears, held from note on to note off.
 * One voice, since a new note on a bass string ends the one before.
 * @param audioContext - The context the voice is made in
 * @param destination - Where the voice plays, such as a gain set to the synth volume
 * @returns The synth, to start and release notes
 */
export const createBassSynth = (
  audioContext: BaseAudioContext,
  destination: AudioNode
): BassSynth => {
  let voice: ReturnType<typeof startVoice> | null = null

  const releaseVoice = (): void => {
    if (!voice) return
    const releaseTime = audioContext.currentTime
    voice.envelope.gain.cancelScheduledValues(releaseTime)
    voice.envelope.gain.setTargetAtTime(0, releaseTime, BASS_SYNTH_RELEASE_SECONDS)
    voice.oscillator.stop(releaseTime + BASS_SYNTH_RELEASE_SECONDS * BASS_SYNTH_RELEASE_SPAN)
    voice = null
  }

  return {
    noteOn: (midiNote, velocity) => {
      releaseVoice()
      voice = startVoice(audioContext, destination, midiNote, velocity)
    },
    noteOff: releaseVoice
  }
}
