import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { writeStorage } from '../storage'
import {
  copyDatabaseToLocal,
  copyLocalToDatabase,
  exportSavedData,
  importSavedData
} from './migrateSavedData'
import { createIndexedDatabaseClient as createIndexedDatabaseClient } from './createIndexedDatabaseClient'
import { startRemoteDatabaseSync } from './syncRemoteDatabase'
import type { RemoteDatabaseClient } from './types'

const createClient = (remote: Record<string, string>): RemoteDatabaseClient => ({
  readAll: vi.fn().mockResolvedValue(remote),
  write: vi.fn().mockResolvedValue(undefined)
})

describe('migrating between local storage and the database', () => {
  beforeEach(() => localStorage.clear())

  it('copies every local entry to the database, overwriting the same keys', async () => {
    localStorage.setItem('strudel-a', 'local')
    localStorage.setItem('strudel-instruments-openrouter-key', 'private')
    const client = createClient({ 'strudel-a': 'old', 'strudel-b': 'kept' })

    const copied = await copyLocalToDatabase(client)

    expect(copied).toEqual(['strudel-a'])
    expect(client.write).toHaveBeenCalledWith('strudel-a', 'local')
    expect(client.write).toHaveBeenCalledTimes(1)
  })

  it('copies every database entry here, overwriting the same keys and skipping device only ones', async () => {
    localStorage.setItem('strudel-a', 'local')
    localStorage.setItem('strudel-instruments-openrouter-key', 'mine')
    const client = createClient({
      'strudel-a': 'remote',
      'strudel-b': 'new',
      'strudel-instruments-openrouter-key': 'theirs',
      other: 'ignored'
    })

    const copied = await copyDatabaseToLocal(client)

    expect(copied.sort()).toEqual(['strudel-a', 'strudel-b'])
    expect(localStorage.getItem('strudel-a')).toBe('remote')
    expect(localStorage.getItem('strudel-instruments-openrouter-key')).toBe('mine')
    expect(localStorage.getItem('other')).toBeNull()
  })
})

describe('export and import of saved data', () => {
  beforeEach(() => localStorage.clear())

  it('round trips the editor entries through a file text', () => {
    localStorage.setItem('strudel-a', '1')
    localStorage.setItem('strudel-instruments-openrouter-key', 'private')
    const text = exportSavedData()
    localStorage.clear()

    const imported = importSavedData(text)

    expect(imported).toEqual(['strudel-a'])
    expect(localStorage.getItem('strudel-a')).toBe('1')
    expect(localStorage.getItem('strudel-instruments-openrouter-key')).toBeNull()
  })

  it.each([
    ['not json'],
    ['[]'],
    ['{"format":"other","entries":{}}'],
    ['{"format":"strudel-saved-data","entries":{"strudel-a":1}}']
  ])('rejects %s without writing anything', (text) => {
    expect(() => importSavedData(text)).toThrow('This is not a Strudel saved data file.')
    expect(localStorage.length).toBe(0)
  })

  it('skips keys that are not the editors own', () => {
    const text = JSON.stringify({
      format: 'strudel-saved-data',
      entries: { 'strudel-a': '1', other: '2' }
    })

    expect(importSavedData(text)).toEqual(['strudel-a'])
    expect(localStorage.getItem('other')).toBeNull()
  })
})

describe('with IndexedDB as the database', () => {
  beforeEach(() => localStorage.clear())

  it('mirrors, and moves data both ways', async () => {
    const client = createIndexedDatabaseClient('migrate')
    localStorage.setItem('strudel-a', 'mine')

    const { result, stop } = await startRemoteDatabaseSync(client)
    writeStorage('strudel-b', 'later')
    stop()
    await copyLocalToDatabase(client)
    localStorage.clear()
    const restored = await copyDatabaseToLocal(client)

    expect(result.pushedKeys).toEqual(['strudel-a'])
    expect(restored.sort()).toEqual(['strudel-a', 'strudel-b'])
    expect(localStorage.getItem('strudel-b')).toBe('later')
  })
})
