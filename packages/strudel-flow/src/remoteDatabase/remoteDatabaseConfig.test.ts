import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearRemoteDatabaseConfig,
  readRemoteDatabaseConfig,
  writeRemoteDatabaseConfig
} from './remoteDatabaseConfig'
import { REMOTE_DATABASE_CONFIG_STORAGE_KEY } from './syncRemoteDatabase'

describe('remote database config', () => {
  beforeEach(() => localStorage.clear())

  it('round trips and clears a connection', () => {
    const config = {
      provider: 'rest',
      url: 'https://x.test',
      authToken: '',
      namespace: 'a'
    } as const

    writeRemoteDatabaseConfig(config)
    expect(readRemoteDatabaseConfig()).toEqual(config)
    clearRemoteDatabaseConfig()

    expect(readRemoteDatabaseConfig()).toBeNull()
  })

  it.each(['not json', '{"provider":"mongo"}', '[]'])('ignores saved text %s', (text) => {
    localStorage.setItem(REMOTE_DATABASE_CONFIG_STORAGE_KEY, text)

    expect(readRemoteDatabaseConfig()).toBeNull()
  })
})
