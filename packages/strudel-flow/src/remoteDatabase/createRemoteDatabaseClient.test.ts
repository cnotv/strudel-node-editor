import { describe, expect, it, vi } from 'vitest'
import { createRemoteDatabaseClient } from './createRemoteDatabaseClient'
import type { RemoteDatabaseConfig } from './types'

const respond = (body: unknown, ok = true): Response =>
  ({ ok, status: ok ? 200 : 500, json: async () => body }) as Response

const baseConfig: RemoteDatabaseConfig = {
  provider: 'firebase',
  url: 'https://demo.firebaseio.com/',
  authToken: 'secret',
  namespace: 'songs'
}

describe('createRemoteDatabaseClient', () => {
  it.each([
    {
      provider: 'firebase',
      url: 'https://demo.firebaseio.com/songs/strudel%2Ekey.json?auth=secret',
      headers: {}
    },
    {
      provider: 'rest',
      url: 'https://demo.firebaseio.com/songs/strudel.key',
      headers: { Authorization: 'Bearer secret' }
    }
  ] as const)('writes through $provider', async ({ provider, url, headers }) => {
    const fetchMock = vi.fn().mockResolvedValue(respond(null))
    const client = createRemoteDatabaseClient({ ...baseConfig, provider }, fetchMock)

    await client.write('strudel.key', 'value')

    const [calledUrl, init] = fetchMock.mock.calls[0]
    expect(calledUrl).toBe(url)
    expect(init.method).toBe('PUT')
    expect(init.body).toBe(JSON.stringify('value'))
    expect(init.headers).toMatchObject(headers)
  })

  it('deletes a key when the value is null', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond(null))

    await createRemoteDatabaseClient(baseConfig, fetchMock).write('a', null)

    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE')
  })

  it('reads every entry, decoding firebase keys and ignoring non text values', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond({ 'a%2Eb': 'one', c: 2 }))

    const entries = await createRemoteDatabaseClient(baseConfig, fetchMock).readAll()

    expect(entries).toEqual({ 'a.b': 'one' })
  })

  it('reads nothing from an empty namespace', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond(null))

    expect(await createRemoteDatabaseClient(baseConfig, fetchMock).readAll()).toEqual({})
  })

  it('rejects when the database answers with an error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond(null, false))

    await expect(createRemoteDatabaseClient(baseConfig, fetchMock).readAll()).rejects.toThrow(
      'Database request failed (500)'
    )
  })

  it.each([
    { provider: 'firebase', url: 'https://demo.firebaseio.com/strudel.json?auth=secret' },
    { provider: 'rest', url: 'https://demo.firebaseio.com/strudel' },
    {
      provider: 'supabase',
      url: 'https://demo.firebaseio.com/rest/v1/strudel_entries?namespace=eq.strudel&select=key,value'
    }
  ] as const)(
    'falls back to a default namespace for $provider when it is empty',
    async ({ provider, url }) => {
      const fetchMock = vi.fn().mockResolvedValue(respond(null))

      await createRemoteDatabaseClient(
        { ...baseConfig, provider, namespace: '  ' },
        fetchMock
      ).readAll()

      expect(fetchMock.mock.calls[0][0]).toBe(url)
    }
  )
})
