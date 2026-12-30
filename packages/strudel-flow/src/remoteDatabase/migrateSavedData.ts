import { writeStorage } from '../storage'
import { isSyncableStorageKey, readLocalEntries } from './syncRemoteDatabase'
import type { RemoteDatabaseClient } from './types'

const SAVED_DATA_FORMAT = 'strudel-saved-data'

/**
 * Copies every local entry to the database; entries the database already has under the same key
 * are overwritten, and entries only the database has are left alone.
 * @param client The database client.
 * @returns The keys that were copied.
 */
export const copyLocalToDatabase = async (client: RemoteDatabaseClient): Promise<string[]> => {
  const entries = Object.entries(readLocalEntries())
  await Promise.all(entries.map(([key, value]) => client.write(key, value)))
  return entries.map(([key]) => key)
}

/**
 * Copies every database entry to local storage, overwriting the same keys. Reload afterwards,
 * since the editor read its stored values when it started.
 * @param client The database client.
 * @returns The keys that were copied.
 */
export const copyDatabaseToLocal = async (client: RemoteDatabaseClient): Promise<string[]> => {
  const entries = Object.entries(await client.readAll()).filter(([key]) =>
    isSyncableStorageKey(key)
  )
  entries.forEach(([key, value]) => writeStorage(key, value))
  return entries.map(([key]) => key)
}

/**
 * Serialises the editor's saved data, without the device only entries, for a file download.
 * @returns The file text.
 */
export const exportSavedData = (): string =>
  JSON.stringify({ format: SAVED_DATA_FORMAT, entries: readLocalEntries() }, null, 2)

const readImportedEntries = (text: string): [string, string][] => {
  const parsed: unknown = (() => {
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  })()
  const entries =
    typeof parsed === 'object' && parsed !== null && 'format' in parsed && 'entries' in parsed
      ? parsed.format === SAVED_DATA_FORMAT && typeof parsed.entries === 'object'
        ? parsed.entries
        : null
      : null
  const pairs = Object.entries(entries ?? {})
  if (entries === null || pairs.some(([, value]) => typeof value !== 'string')) {
    throw new Error('This is not a Strudel saved data file.')
  }
  return pairs.filter((pair): pair is [string, string] => typeof pair[1] === 'string')
}

/**
 * Writes the entries of a saved data file to local storage, overwriting the same keys; a
 * connected database mirrors them. The whole file is checked before anything is written.
 * @param text The file text.
 * @returns The keys that were imported.
 */
export const importSavedData = (text: string): string[] => {
  const entries = readImportedEntries(text).filter(([key]) => isSyncableStorageKey(key))
  entries.forEach(([key, value]) => writeStorage(key, value))
  return entries.map(([key]) => key)
}
