type StorageWriteListener = (key: string, value: string | null) => void

const writeListeners: { value: StorageWriteListener[] } = { value: [] }

/**
 * Listens to every value the editor stores, so a connected database can mirror it.
 * @param listener Called with the key and its new value, or null when the key is removed.
 * @returns A function that stops listening.
 */
export const subscribeToStorageWrites = (listener: StorageWriteListener): (() => void) => {
  writeListeners.value = [...writeListeners.value, listener]
  return () => {
    writeListeners.value = writeListeners.value.filter((existing) => existing !== listener)
  }
}

/**
 * Tells the listeners that a value was stored; every module that writes local storage calls it.
 * @param key The storage key.
 * @param value The new value, or null when the key was removed.
 */
export const notifyStorageWrite = (key: string, value: string | null): void => {
  writeListeners.value.forEach((listener) => listener(key, value))
}

/**
 * Reads a stored value, treating unavailable storage as empty.
 * @param key The storage key.
 * @returns The value, or null.
 */
export const readStorage = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/**
 * Stores a value; nothing happens when storage is unavailable.
 * @param key The storage key.
 * @param value The value.
 */
export const writeStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value)
    notifyStorageWrite(key, value)
  } catch {
    // Storage is unavailable; the value simply is not remembered.
  }
}
