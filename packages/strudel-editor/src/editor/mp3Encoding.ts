import {
  AudioSample,
  AudioSampleSource,
  BufferTarget,
  Mp3OutputFormat,
  Output,
  canEncodeAudio
} from 'mediabunny'
import { registerMp3Encoder } from '@mediabunny/mp3-encoder'

const MP3_BIT_RATE = 192_000

/**
 * Encodes rendered audio as an MP3 file.
 * @param channels - one buffer of samples per channel, all the same length
 * @param sampleRate - samples per second
 * @returns the complete file
 */
export const encodeMp3 = async (
  channels: Float32Array[],
  sampleRate: number
): Promise<ArrayBuffer> => {
  // Browsers ship no MP3 encoder in WebCodecs, so a WASM build of LAME fills the gap.
  if (!(await canEncodeAudio('mp3'))) {
    registerMp3Encoder()
  }
  const target = new BufferTarget()
  const output = new Output({ format: new Mp3OutputFormat(), target })
  const source = new AudioSampleSource({ codec: 'mp3', bitrate: MP3_BIT_RATE })
  output.addAudioTrack(source)
  await output.start()
  await source.add(
    new AudioSample({
      data: Float32Array.from(channels.flatMap((channel) => [...channel])),
      format: 'f32-planar',
      numberOfChannels: channels.length,
      sampleRate,
      timestamp: 0
    })
  )
  await output.finalize()
  const file = target.buffer
  if (file === null) {
    throw new Error('The MP3 encoder produced no file')
  }
  return file
}
