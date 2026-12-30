import { readStorage, writeStorage } from '../storage'
import { REMOTE_DATABASE_CONFIG_STORAGE_KEY } from './syncRemoteDatabase'
import type { RemoteDatabaseConfig } from './types'

const providers: unknown[] = ['indexeddb', 'firebase', 'supabase', 'rest']

const isProvider = (value: unknown): boolean => providers.includes(value)

const isConfig = (value: unknown): value is RemoteDatabaseConfig =>
  typeof value === 'object' &&
  value !== null &&
  'provider' in value &&
  isProvider(value.provider) &&
  ['url', 'authToken', 'namespace'].every(
    (field) => field in value && typeof Reflect.get(value, field) === 'string'
  )

/**
 * Reads the saved database connection.
 * @returns The connection, or null when none is saved or the saved text is not one.
 */
export const readRemoteDatabaseConfig = (): RemoteDatabaseConfig | null => {
  const stored = readStorage(REMOTE_DATABASE_CONFIG_STORAGE_KEY)
  if (stored === null) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(stored)
    return isConfig(parsed) ? parsed : null
  } catch {
    return null
  }
}

/**
 * Saves the database connection on this device.
 * @param config The connection to remember.
 */
export const writeRemoteDatabaseConfig = (config: RemoteDatabaseConfig): void => {
  writeStorage(REMOTE_DATABASE_CONFIG_STORAGE_KEY, JSON.stringify(config))
}

/**
 * Forgets the saved database connection.
 */
export const clearRemoteDatabaseConfig = (): void => {
  try {
    localStorage.removeItem(REMOTE_DATABASE_CONFIG_STORAGE_KEY)
  } catch {
    // Storage is unavailable, so there is nothing saved to forget.
  }
}
