import type { FetchFunction, RemoteDatabaseClient, RemoteDatabaseConfig } from './types'

// Firebase rejects keys holding these characters, so they are percent-encoded before storing.
const encodeFirebaseKey = (key: string): string => encodeURIComponent(key).replace(/\./g, '%2E')

const decodeFirebaseKey = (key: string): string => decodeURIComponent(key)

const trimTrailingSlash = (url: string): string => url.replace(/\/+$/, '')

const assertOk = (response: Response): Response => {
  if (!response.ok) {
    throw new Error(`Database request failed (${response.status})`)
  }
  return response
}

const toTextEntries = (body: unknown, decodeKey: (key: string) => string) =>
  Object.fromEntries(
    Object.entries(typeof body === 'object' && body !== null ? body : {})
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
      .map(([key, value]) => [decodeKey(key), value])
  )

const createFirebaseClient = (
  { url, authToken, namespace }: RemoteDatabaseConfig,
  request: FetchFunction
): RemoteDatabaseClient => {
  const base = `${trimTrailingSlash(url)}/${namespace}`
  const query = authToken ? `?auth=${encodeURIComponent(authToken)}` : ''
  return {
    readAll: async () =>
      toTextEntries(
        await assertOk(await request(`${base}.json${query}`)).json(),
        decodeFirebaseKey
      ),
    write: async (key, value) => {
      assertOk(
        await request(`${base}/${encodeFirebaseKey(key)}.json${query}`, {
          method: value === null ? 'DELETE' : 'PUT',
          body: value === null ? undefined : JSON.stringify(value),
          headers: {}
        })
      )
    }
  }
}

// A plain JSON endpoint: GET the namespace for an object of entries, PUT or DELETE one key.
const createRestClient = (
  { url, authToken, namespace }: RemoteDatabaseConfig,
  request: FetchFunction
): RemoteDatabaseClient => {
  const base = `${trimTrailingSlash(url)}/${namespace}`
  const headers: Record<string, string> = authToken
    ? { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' }
  return {
    readAll: async () =>
      toTextEntries(await assertOk(await request(base, { headers })).json(), (key) => key),
    write: async (key, value) => {
      assertOk(
        await request(`${base}/${key}`, {
          method: value === null ? 'DELETE' : 'PUT',
          body: value === null ? undefined : JSON.stringify(value),
          headers
        })
      )
    }
  }
}

/**
 * Builds the client for the chosen database provider.
 * @param config The provider, address, token and namespace the person entered.
 * @param request The fetch implementation, replaceable in tests.
 * @returns A client that reads every entry and writes or removes one.
 */
export const createRemoteDatabaseClient = (
  config: RemoteDatabaseConfig,
  request: FetchFunction = (input, init) => fetch(input, init)
): RemoteDatabaseClient =>
  config.provider === 'firebase'
    ? createFirebaseClient(config, request)
    : createRestClient(config, request)
