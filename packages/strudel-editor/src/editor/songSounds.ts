import { isRecordModule } from './strudelModules'

const SOUND_KEYS = ['s', 'bank', 'n', 'note'] as const

const readSoundValue = (value: unknown): Record<string, unknown> | null => {
  if (!isRecordModule(value) || typeof value.s !== 'string') return null
  return Object.fromEntries(
    SOUND_KEYS.filter((key) => value[key] !== undefined).map((key) => [key, value[key]])
  )
}

/**
 * The distinct recordings a song's notes need, since one sound keeps a file per bank, note and
 * sample number. Effects are left out: they change how a file sounds, not which one is fetched.
 * @param haps - the song's notes
 * @returns one value per file to fetch, as superdough takes it
 */
export const readSongSoundValues = (haps: { value: unknown }[]): Record<string, unknown>[] => {
  const values = haps.flatMap((hap) => readSoundValue(hap.value) ?? [])
  return [...new Map(values.map((value) => [JSON.stringify(value), value])).values()]
}
