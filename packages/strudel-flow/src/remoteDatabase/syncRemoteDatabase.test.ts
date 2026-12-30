import { beforeEach, describe, expect, it, vi } from 'vitest'
import { writeStorage } from '../storage'
import {
  isSyncableStorageKey,
  mergeEntries,
  startRemoteDatabaseSync,
  REMOTE_DATABASE_CONFIG_STORAGE_KEY
} from './syncRemoteDatabase'
import type { RemoteDatabaseClient } from './types'

describe('isSyncableStorageKey', () => {
  it.each([
    ['strudel-editor-saved-patterns', true],
    ['strudel-instruments-openrouter-key', false],
    [REMOTE_DATABASE_CONFIG_STORAGE_KEY, false],
    ['other-app-key', false]
  ])('%s -> %s', (key, expected) => {
    expect(isSyncableStorageKey(key)).toBe(expected)
  })
})

describe('mergeEntries', () => {
  it('keeps local values, pulls missing ones and pushes what the remote lacks', () => {
    const merged = mergeEntries({ a: '1', b: 'local' }, { b: 'remote', c: '3' })

    expect(merged.toPull).toEqual({ c: '3' })
    expect(merged.toPush).toEqual({ a: '1' })
  })
})

describe('startRemoteDatabaseSync', () => {
  beforeEach(() => localStorage.clear())

  const createClient = (remote: Record<string, string>): RemoteDatabaseClient => ({
    readAll: vi.fn().mockResolvedValue(remote),
    write: vi.fn().mockResolvedValue(undefined)
  })

  it('merges on connect and mirrors later writes until stopped', async () => {
    localStorage.setItem('strudel-local', 'mine')
    localStorage.setItem('strudel-instruments-openrouter-key', 'private')
    const client = createClient({ 'strudel-remote': 'theirs' })

    const { result, stop } = await startRemoteDatabaseSync(client)
    writeStorage('strudel-later', 'new')
    stop()
    writeStorage('strudel-after-stop', 'ignored')

    expect(result.pulledKeys).toEqual(['strudel-remote'])
    expect(localStorage.getItem('strudel-remote')).toBe('theirs')
    expect(client.write).toHaveBeenCalledWith('strudel-local', 'mine')
    expect(client.write).not.toHaveBeenCalledWith('strudel-instruments-openrouter-key', 'private')
    expect(client.write).toHaveBeenCalledWith('strudel-later', 'new')
    expect(client.write).not.toHaveBeenCalledWith('strudel-after-stop', 'ignored')
  })
})
