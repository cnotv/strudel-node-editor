import { subscribeToStorageWrites } from '../storage'
import type { RemoteDatabaseClient, SyncResult } from './types'

export const REMOTE_DATABASE_CONFIG_STORAGE_KEY = 'strudel-remote-database'

// The OpenRouter key is a secret that must stay on this device, and the connection itself is
// per device, so neither is ever copied to a database.
const DEVICE_ONLY_KEYS = new Set([
  REMOTE_DATABASE_CONFIG_STORAGE_KEY,
  'strudel-instruments-openrouter-key'
])

/**
 * Whether a local storage entry belongs to the editor and may be copied to a database.
 * @param key The storage key.
 * @returns True for the editor's own entries that are not device only.
 */
export const isSyncableStorageKey = (key: string): boolean =>
  key.startsWith('strudel') && !DEVICE_ONLY_KEYS.has(key)

/**
 * Decides what moves where on connect. Local values win, so connecting never overwrites work.
 * @param local The editor's entries on this device.
 * @param remote The entries already in the database.
 * @returns The entries to copy here and the entries to copy to the database.
 */
export const mergeEntries = (
  local: Record<string, string>,
  remote: Record<string, string>
): { toPull: Record<string, string>; toPush: Record<string, string> } => ({
  toPull: Object.fromEntries(Object.entries(remote).filter(([key]) => !(key in local))),
  toPush: Object.fromEntries(Object.entries(local).filter(([key]) => !(key in remote)))
})

/**
 * Reads the editor's own entries from local storage, leaving out device only ones.
 * @returns The entries by key.
 */
export const readLocalEntries = (): Record<string, string> =>
  Object.fromEntries(
    Object.keys(localStorage)
      .filter(isSyncableStorageKey)
      .flatMap((key) => {
        const value = localStorage.getItem(key)
        return value === null ? [] : [[key, value] as const]
      })
  )

/**
 * Connects local storage to a database: merges once, then mirrors every later write. A failed
 * mirror is dropped so a database outage never blocks the editor.
 * @param client The database client.
 * @returns What the merge moved, and a function that stops mirroring.
 */
export const startRemoteDatabaseSync = async (
  client: RemoteDatabaseClient
): Promise<{ result: SyncResult; stop: () => void }> => {
  const { toPull, toPush } = mergeEntries(
    readLocalEntries(),
    Object.fromEntries(
      Object.entries(await client.readAll()).filter(([key]) => isSyncableStorageKey(key))
    )
  )
  Object.entries(toPull).forEach(([key, value]) => localStorage.setItem(key, value))
  await Promise.all(Object.entries(toPush).map(([key, value]) => client.write(key, value)))
  const stop = subscribeToStorageWrites((key, value) => {
    if (isSyncableStorageKey(key)) {
      client.write(key, value).catch(() => undefined)
    }
  })
  return {
    result: { pulledKeys: Object.keys(toPull), pushedKeys: Object.keys(toPush) },
    stop
  }
}
