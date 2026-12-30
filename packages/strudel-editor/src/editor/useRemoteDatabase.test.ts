import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
})
