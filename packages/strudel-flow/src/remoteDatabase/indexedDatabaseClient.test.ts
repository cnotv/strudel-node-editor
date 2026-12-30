import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createRemoteDatabaseClient } from './createRemoteDatabaseClient'
import { createIndexedDatabaseClient } from './createIndexedDatabaseClient'

describe('createIndexedDatabaseClient', () => {
  beforeEach(() => {
    indexedDB.deleteDatabase('strudel-test')
  })

  it('writes, reads back, overwrites and deletes entries', async () => {
    const client = createIndexedDatabaseClient('test')

    await client.write('strudel-a', 'one')
    await client.write('strudel-b', 'two')
    await client.write('strudel-a', 'uno')
    await client.write('strudel-b', null)

    expect(await client.readAll()).toEqual({ 'strudel-a': 'uno' })
  })

  it('keeps namespaces apart', async () => {
    await createIndexedDatabaseClient('first').write('strudel-a', '1')

    expect(await createIndexedDatabaseClient('second').readAll()).toEqual({})
    indexedDB.deleteDatabase('strudel-first')
    indexedDB.deleteDatabase('strudel-second')
  })

  it('rejects when IndexedDB is unavailable', async () => {
    const original = globalThis.indexedDB
    Object.defineProperty(globalThis, 'indexedDB', { value: undefined, configurable: true })

    await expect(createIndexedDatabaseClient('test').readAll()).rejects.toThrow(
      'IndexedDB is not available in this browser.'
    )
    Object.defineProperty(globalThis, 'indexedDB', { value: original, configurable: true })
  })

  it('uses the default namespace when none is given', async () => {
    const config = { provider: 'indexeddb', url: '', authToken: '', namespace: '' } as const

    await createRemoteDatabaseClient(config).write('strudel-a', '1')

    expect(await createIndexedDatabaseClient('strudel').readAll()).toEqual({ 'strudel-a': '1' })
    indexedDB.deleteDatabase('strudel-strudel')
  })
})
