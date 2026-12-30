import 'fake-indexeddb/auto'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FetchFunction } from '@webgamekit/strudel-flow'
import { useRemoteDatabase } from './useRemoteDatabase'

describe('useRemoteDatabase', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('stays disconnected when nothing is saved', async () => {
    const database = useRemoteDatabase()

    await database.connectSaved()

    expect(database.status).toBe('disconnected')
  })

  it('connects, saves the connection and asks for a reload after pulling', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ strudel_x: 'v' }) })
    )
    const database = useRemoteDatabase()
    database.config = { provider: 'rest', url: 'https://x.test', authToken: '', namespace: 'n' }

    await database.connect()

    expect(database.status).toBe('connected')
    expect(database.needsReload).toBe(true)
    expect(localStorage.getItem('strudel-remote-database')).toContain('https://x.test')
    database.forget()
    expect(localStorage.getItem('strudel-remote-database')).toBeNull()
    vi.unstubAllGlobals()
  })

  it('reports a failure without blocking the editor', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => null })
    )
    const database = useRemoteDatabase()
    database.config = { provider: 'firebase', url: 'https://x.test', authToken: '', namespace: 'n' }

    await database.connect()

    expect(database.status).toBe('failed')
    expect(database.message).toBe('Database request failed (401)')
    vi.unstubAllGlobals()
  })

  it('imports a saved data file and asks for a reload', async () => {
    const database = useRemoteDatabase()
    const file = {
      text: async () =>
        JSON.stringify({ format: 'strudel-saved-data', entries: { 'strudel-a': '1' } })
    }

    await database.importFromFile(file)

    expect(localStorage.getItem('strudel-a')).toBe('1')
    expect(database.needsReload).toBe(true)
    expect(database.message).toBe('Imported 1 entries from the file.')
  })

  it('explains a file that is not saved data', async () => {
    const database = useRemoteDatabase()

    await database.importFromFile({ text: async () => 'nope' })

    expect(database.message).toBe('This is not a Strudel saved data file.')
  })

  it('copies local data to the database and back through the saved connection', async () => {
    const remote: Record<string, string> = {}
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string, init?: Parameters<FetchFunction>[1]) => {
        const key = new URL(input).pathname.split('/').pop() ?? ''
        if (init?.method === 'PUT') {
          remote[key] = JSON.parse(String(init.body))
        }
        return { ok: true, status: 200, json: async () => (init?.method ? null : remote) }
      })
    )
    localStorage.setItem('strudel-a', 'mine')
    const database = useRemoteDatabase()
    database.config = { provider: 'rest', url: 'https://x.test', authToken: '', namespace: 'n' }

    await database.copyToDatabase()
    localStorage.clear()
    await database.copyFromDatabase()

    expect(localStorage.getItem('strudel-a')).toBe('mine')
    expect(database.needsReload).toBe(true)
    vi.unstubAllGlobals()
  })

  it('connects to IndexedDB without an address', async () => {
    const database = useRemoteDatabase()
    database.config = { provider: 'indexeddb', url: '', authToken: '', namespace: 'store-test' }
    localStorage.setItem('strudel-a', 'mine')

    await database.connect()

    expect(database.isConfigured).toBe(true)
    expect(database.status).toBe('connected')
    expect(database.message).toBe('Copied 0 entries here and 1 to the database.')
  })

  it('needs an address for a network provider', () => {
    const database = useRemoteDatabase()
    database.config = { provider: 'rest', url: '', authToken: '', namespace: 'n' }

    expect(database.isConfigured).toBe(false)
  })
})
