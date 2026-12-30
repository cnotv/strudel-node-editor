import type { RemoteDatabaseClient } from './types'

const STORE_NAME = 'entries'

const waitForRequest = <Result>(request: IDBRequest<Result>): Promise<Result> =>
  new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result))
    request.addEventListener('error', () =>
      reject(request.error ?? new Error('IndexedDB request failed.'))
    )
  })

const openDatabase = (namespace: string): Promise<IDBDatabase> => {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this browser.'))
  }
  const request = indexedDB.open(`strudel-${namespace}`, 1)
  request.addEventListener('upgradeneeded', () => request.result.createObjectStore(STORE_NAME))
  return waitForRequest(request)
}

const waitForTransaction = (transaction: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    transaction.addEventListener('complete', () => resolve())
    transaction.addEventListener('error', () =>
      reject(transaction.error ?? new Error('IndexedDB write failed.'))
    )
  })

/**
 * A client for this browser's IndexedDB, one database per namespace. It follows the same
 * interface as the network providers, so merging, copying and mirroring work unchanged. The
 * editor still reads from local storage, which stays the fast synchronous copy.
 * @param namespace Names the database, so several sets of data can live side by side.
 * @returns A client that reads every entry and writes or removes one.
 */
export const createIndexedDatabaseClient = (namespace: string): RemoteDatabaseClient => ({
  readAll: async () => {
    const database = await openDatabase(namespace)
    const store = database.transaction(STORE_NAME).objectStore(STORE_NAME)
    const [keys, values] = await Promise.all([
      waitForRequest(store.getAllKeys()),
      waitForRequest(store.getAll())
    ])
    database.close()
    return Object.fromEntries(
      keys.flatMap((key, index) =>
        typeof key === 'string' && typeof values[index] === 'string'
          ? [[key, values[index]] as const]
          : []
      )
    )
  },
  write: async (key, value) => {
    const database = await openDatabase(namespace)
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    if (value === null) {
      store.delete(key)
    } else {
      store.put(value, key)
    }
    await waitForTransaction(transaction)
    database.close()
  }
})
