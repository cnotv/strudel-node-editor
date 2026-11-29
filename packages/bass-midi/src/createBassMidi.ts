import wasmUrl from './bass_midi.wasm?url'
import workletUrl from './bassMidi.worklet.ts?worker&url'
import { BASS_MIDI_PROCESSOR_NAME } from './config'
import { createNotePairer, formatNoteLog } from './noteEvents'
import type {
  BassMidiHandle,
  BassMidiOptions,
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
 * Listens to a bass on an audio interface input and reports each note it hears, live.
 * Nothing is played back: the detector's output is silent.
 * @param options Input device and channel, calibration and note callbacks.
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
    onPitch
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
  source.connect(splitter)
  splitter.connect(detectorNode, Math.min(inputChannel, inputChannelCount - 1), 0)
  // Connected so the graph keeps pulling the node; it writes no samples, so this is silence.
  detectorNode.connect(audioContext.destination)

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
      if (noteOn) onNoteOn?.(noteOn)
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
    stop: async () => {
      detectorNode.disconnect()
      source.disconnect()
      stream.getTracks().forEach((track) => track.stop())
      await audioContext.close()
    }
  }
}
