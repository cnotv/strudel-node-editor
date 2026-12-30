import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createRemoteDatabaseClient } from './createRemoteDatabaseClient'
import { copyDatabaseToLocal, copyLocalToDatabase } from './migrateSavedData'
import { startRemoteDatabaseSync } from './syncRemoteDatabase'
import type { FetchFunction, RemoteDatabaseConfig } from './types'

const jsonResponse = (body: unknown): Response =>
  ({ ok: true, status: 200, json: async () => body }) as Response

type Store = Map<string, string>

const listEntries = (store: Store, namespace: string): [string, string][] =>
  [...store]
    .filter(([id]) => id.startsWith(`${namespace}/`))
    .map(([id, value]) => [id.slice(namespace.length + 1), value])

const stripOperator = (value: string | null): string => (value ?? '').replace('eq.', '')

const handleSupabase = (store: Store, url: URL, method: string, body: unknown): Response => {
  const namespace = stripOperator(url.searchParams.get('namespace'))
  if (method === 'GET') {
    return jsonResponse(listEntries(store, namespace).map(([key, value]) => ({ key, value })))
  }
  if (method === 'POST') {
    const row = JSON.parse(String(body))
    store.set(`${row.namespace}/${row.key}`, row.value)
  } else {
    store.delete(`${namespace}/${stripOperator(url.searchParams.get('key'))}`)
  }
  return jsonResponse(null)
}

const handleKeyedJson = (store: Store, url: URL, method: string, body: unknown): Response => {
  const [namespace, key] = url.pathname
    .replace(/\.json$/, '')
    .slice(1)
    .split('/')
  if (key === undefined) {
    return jsonResponse(Object.fromEntries(listEntries(store, namespace)))
  }
  if (method === 'DELETE') {
    store.delete(`${namespace}/${key}`)
  } else {
    store.set(`${namespace}/${key}`, JSON.parse(String(body)))
  }
  return jsonResponse(null)
}

// In-memory stand-ins that speak each provider's wire format, so the client is exercised end
// to end without a network.
const createFakeServer = (provider: RemoteDatabaseConfig['provider']) => {
  const store: Store = new Map()
  const handle = provider === 'supabase' ? handleSupabase : handleKeyedJson
  const fetchFake: FetchFunction = async (input, init) =>
    handle(store, new URL(input), init?.method ?? 'GET', init?.body)
  return { store, fetchFake }
}

// IndexedDB runs its real client against an in-memory implementation of the browser API, so it
// goes through exactly the same cases as the network providers; each case gets its own database.
const testCounter = { value: 0 }
const nextNamespace = (): string => {
  testCounter.value += 1
  return `songs-${testCounter.value}`
}

describe.each(['indexeddb', 'firebase', 'supabase', 'rest'] as const)(
  '%s round trip',
  (provider) => {
    beforeEach(() => localStorage.clear())

    it('writes, reads back, overwrites and deletes entries', async () => {
      const { fetchFake } = createFakeServer(provider)
      const client = createRemoteDatabaseClient(
        { provider, url: 'https://db.test', authToken: 'token', namespace: nextNamespace() },
        fetchFake
      )

      await client.write('strudel-a', 'one')
      await client.write('strudel-b', 'two')
      await client.write('strudel-a', 'uno')
      await client.write('strudel-b', null)

      expect(await client.readAll()).toEqual({ 'strudel-a': 'uno' })
    })

    it('syncs a device with an existing database through the same client', async () => {
      const { fetchFake } = createFakeServer(provider)
      const config = { provider, url: 'https://db.test', authToken: '', namespace: nextNamespace() }
      const client = createRemoteDatabaseClient(config, fetchFake)
      await client.write('strudel-from-db', 'remote')
      localStorage.setItem('strudel-local', 'mine')

      const { result, stop } = await startRemoteDatabaseSync(client)
      stop()

      expect(result).toEqual({ pulledKeys: ['strudel-from-db'], pushedKeys: ['strudel-local'] })
      expect(localStorage.getItem('strudel-from-db')).toBe('remote')
      expect(await client.readAll()).toEqual({
        'strudel-from-db': 'remote',
        'strudel-local': 'mine'
      })
    })

    it('migrates both ways through the same client', async () => {
      const { fetchFake } = createFakeServer(provider)
      const client = createRemoteDatabaseClient(
        { provider, url: 'https://db.test', authToken: '', namespace: nextNamespace() },
        fetchFake
      )
      localStorage.setItem('strudel-local', 'mine')

      await copyLocalToDatabase(client)
      localStorage.clear()
      const restored = await copyDatabaseToLocal(client)

      expect(restored).toEqual(['strudel-local'])
      expect(localStorage.getItem('strudel-local')).toBe('mine')
    })
  }
)
