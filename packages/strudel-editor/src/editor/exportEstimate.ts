import type { StrudelExportFormat } from './types'

const WAV_HEADER_BYTES = 44
const WAV_CHANNELS = 2
const WAV_BYTES_PER_SAMPLE = 2
const MP3_BYTES_PER_SECOND = 128_000 / 8
const BYTES_PER_KILOBYTE = 1024
const SECONDS_PER_MINUTE = 60

type ExportEstimate = {
  /** How long the rendered sound lasts. */
  audioSeconds: number
  /** The file's size, or null when it depends on the notes rather than the length. */
  bytes: number | null
}

/**
 * What an export will come to, worked out before it renders.
 * @param options - the format, how many cycles go in, the tempo, and the WAV sample rate
 * @returns the length of the sound and the file's size where that follows from the length
 */
export const estimateExport = ({
  format,
  cycleCount,
  cyclesPerSecond,
  sampleRate
}: {
  format: StrudelExportFormat
  cycleCount: number
  cyclesPerSecond: number
  sampleRate: number
}): ExportEstimate => {
  const audioSeconds = cyclesPerSecond > 0 ? cycleCount / cyclesPerSecond : 0
  const sizes: Partial<Record<StrudelExportFormat, number>> = {
    wav: WAV_HEADER_BYTES + audioSeconds * sampleRate * WAV_CHANNELS * WAV_BYTES_PER_SAMPLE,
    mp3: audioSeconds * MP3_BYTES_PER_SECOND
  }
  return { audioSeconds, bytes: sizes[format] ?? null }
}

/**
 * A file size a person can read.
 * @param bytes - the size in bytes
 * @returns for example "512 KB" or "2.8 MB"
 */
export const formatBytes = (bytes: number): string => {
  const kilobytes = bytes / BYTES_PER_KILOBYTE
  return kilobytes < BYTES_PER_KILOBYTE
    ? `${Math.max(1, Math.round(kilobytes))} KB`
    : `${(kilobytes / BYTES_PER_KILOBYTE).toFixed(1)} MB`
}

/**
 * A length of time as minutes and seconds.
 * @param totalSeconds - the time, in seconds
 * @returns for example "0:07" or "2:30"
 */
export const formatElapsed = (totalSeconds: number): string => {
  const wholeSeconds = Math.max(0, Math.floor(totalSeconds))
  const seconds = wholeSeconds % SECONDS_PER_MINUTE
  return `${Math.floor(wholeSeconds / SECONDS_PER_MINUTE)}:${String(seconds).padStart(2, '0')}`
}
