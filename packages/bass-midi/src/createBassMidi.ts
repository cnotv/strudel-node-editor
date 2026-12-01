import wasmUrl from './bass_midi.wasm?url'
import workletUrl from './bassMidi.worklet.ts?worker&url'
import { createBassSynth } from './bassSynth'
import { BASS_MIDI_PROCESSOR_NAME, BASS_OUTPUT_RAMP_SECONDS } from './config'
import { createNotePairer, formatNoteLog } from './noteEvents'
import type {
  BassMidiHandle,
  BassMidiOptions,
  BassMidiOutput,
  BassMidiProcessorOptions,
  MainToWorkletMessage,
  WorkletToMainMessage
} from './types'

/**
 * Audio inputs the browser can see. Labels stay empty until the page has microphone
 * permission, which `createBassMidi` asks for.
 * @returns Every `audioinput` device.
 */
export const listAudioInputs = async (): Promise<MediaDeviceInfo[]> =>
  (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === 'audioinput')

const openBassInput = (deviceId: string | undefined): Promise<MediaStream> =>
  navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      channelCount: { ideal: 2 },
      // The browser's voice processing smears pitch and pumps the level, so all of it stays off.
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    }
  })

/**
 * Listens to a bass on an audio interface input and reports each note it hears, live. It can play
 * the bass back too, raw or as a synth voice, at the volumes `output` sets; both start silent.
 * @param options Input device and channel, calibration, output volumes and note callbacks.
 * @returns A handle to retune the detector or stop listening.
 */
export const createBassMidi = async (options: BassMidiOptions = {}): Promise<BassMidiHandle> => {
  const {
    deviceId,
    inputChannel = 0,
    params = {},
    onNoteOn,
    onNoteOff,
    onInharmonicity,
    onLog,
    onPitch,
    output = {}
  } = options
  const stream = await openBassInput(deviceId)
  const audioContext = new AudioContext({ latencyHint: 'interactive' })
  const [wasmModule] = await Promise.all([
    WebAssembly.compileStreaming(fetch(wasmUrl)),
    audioContext.audioWorklet.addModule(workletUrl)
  ])

  const source = audioContext.createMediaStreamSource(stream)
  const inputChannelCount = stream.getAudioTracks()[0]?.getSettings().channelCount ?? 1
  const splitter = audioContext.createChannelSplitter(inputChannelCount)
  const processorOptions: BassMidiProcessorOptions = { wasmModule, params }
  const detectorNode = new AudioWorkletNode(audioContext, BASS_MIDI_PROCESSOR_NAME, {
    processorOptions
  })
  const splitterOutput = Math.min(inputChannel, inputChannelCount - 1)
  source.connect(splitter)
  splitter.connect(detectorNode, splitterOutput, 0)
  // Connected so the graph keeps pulling the node; it writes no samples, so this is silence.
  detectorNode.connect(audioContext.destination)

  const monitorGain = new GainNode(audioContext, { gain: output.monitorVolume ?? 0 })
  const synthGain = new GainNode(audioContext, { gain: output.synthVolume ?? 0 })
  // The one input channel is mono; the destination plays it on both speakers.
  splitter.connect(monitorGain, splitterOutput, 0)
  monitorGain.connect(audioContext.destination)
  synthGain.connect(audioContext.destination)
  const synth = createBassSynth(audioContext, synthGain)

  const rampVolume = (gain: GainNode, volume: number | undefined): void => {
    if (volume !== undefined)
      gain.gain.setTargetAtTime(volume, audioContext.currentTime, BASS_OUTPUT_RAMP_SECONDS)
  }

  const pairNote = createNotePairer()
  detectorNode.port.addEventListener('message', ({ data }: MessageEvent<WorkletToMainMessage>) => {
    data.events.forEach((event) => {
      if (event.kind === 'inharmonicity') {
        onInharmonicity?.({
          midi: event.midi,
          time: event.time,
          inharmonicity: event.inharmonicity
        })
        return
      }
      const { noteOn, noteOff } = pairNote(event)
      if (noteOff) synth.noteOff()
      if (noteOn) {
        synth.noteOn(noteOn.midi, noteOn.velocity)
        onNoteOn?.(noteOn)
      }
      if (noteOff) {
        onNoteOff?.(noteOff)
        onLog?.(formatNoteLog(noteOff))
      }
    })
    onPitch?.(data.frequency)
  })
  detectorNode.port.start()

  return {
    audioContext,
    inputChannelCount,
    setParams: (nextParameters) => {
      const message: MainToWorkletMessage = { params: nextParameters }
      detectorNode.port.postMessage(message)
    },
    setOutput: ({ monitorVolume, synthVolume }: Partial<BassMidiOutput>) => {
      rampVolume(monitorGain, monitorVolume)
      rampVolume(synthGain, synthVolume)
    },
    stop: async () => {
      synth.noteOff()
      detectorNode.disconnect()
      source.disconnect()
      stream.getTracks().forEach((track) => track.stop())
      await audioContext.close()
    }
  }
}
