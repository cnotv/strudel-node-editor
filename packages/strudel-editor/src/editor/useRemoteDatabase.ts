import {
  clearRemoteDatabaseConfig,
  copyDatabaseToLocal,
  copyLocalToDatabase,
  exportSavedData,
  importSavedData,
  createRemoteDatabaseClient,
  readRemoteDatabaseConfig,
  startRemoteDatabaseSync,
  writeRemoteDatabaseConfig,
  type RemoteDatabaseConfig
} from '@webgamekit/strudel-flow'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const emptyConfig: RemoteDatabaseConfig = {
  provider: 'indexeddb',
  url: '',
  authToken: '',
  namespace: 'strudel'
}

/**
 * The optional custom database. Local storage stays the default and the source the editor reads;
 * once a database is connected, its entries are merged in and every later write is mirrored.
 */
export const useRemoteDatabase = defineStore('strudelRemoteDatabase', () => {
  const config = ref<RemoteDatabaseConfig>(readRemoteDatabaseConfig() ?? { ...emptyConfig })
  const status = ref<'disconnected' | 'connecting' | 'connected' | 'failed'>('disconnected')
  const message = ref('')
  const needsReload = ref(false)
  const stopSync = ref<(() => void) | null>(null)

  const disconnect = (): void => {
    stopSync.value?.()
    stopSync.value = null
    status.value = 'disconnected'
  }

  const connect = async (): Promise<void> => {
    disconnect()
    status.value = 'connecting'
    message.value = ''
    try {
      const { result, stop } = await startRemoteDatabaseSync(
        createRemoteDatabaseClient(config.value)
      )
      writeRemoteDatabaseConfig(config.value)
      stopSync.value = stop
      status.value = 'connected'
      needsReload.value = result.pulledKeys.length > 0
      message.value = `Copied ${result.pulledKeys.length} entries here and ${result.pushedKeys.length} to the database.`
    } catch (error) {
      status.value = 'failed'
      message.value = error instanceof Error ? error.message : 'Could not reach the database.'
    }
  }

  const forget = (): void => {
    disconnect()
    clearRemoteDatabaseConfig()
    config.value = { ...emptyConfig }
    message.value = ''
  }

  const runCopy = async (
    copy: (client: ReturnType<typeof createRemoteDatabaseClient>) => Promise<string[]>,
    summarise: (copiedCount: number) => string
  ): Promise<void> => {
    message.value = ''
    try {
      message.value = summarise((await copy(createRemoteDatabaseClient(config.value))).length)
    } catch (error) {
      message.value = error instanceof Error ? error.message : 'Could not reach the database.'
    }
  }

  const copyToDatabase = (): Promise<void> =>
    runCopy(
      copyLocalToDatabase,
      (count) => `Copied ${count} entries from this browser to the database.`
    )

  const copyFromDatabase = async (): Promise<void> => {
    await runCopy(
      copyDatabaseToLocal,
      (count) => `Copied ${count} entries from the database to this browser.`
    )
    needsReload.value = true
  }

  const exportToFile = (): void => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportSavedData()], { type: 'application/json' }))
    link.download = 'strudel-saved-data.json'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const importFromFile = async (file: { text: () => Promise<string> }): Promise<void> => {
    try {
      message.value = `Imported ${importSavedData(await file.text()).length} entries from the file.`
      needsReload.value = true
    } catch (error) {
      message.value = error instanceof Error ? error.message : 'Could not read the file.'
    }
  }

  const isConfigured = computed(
    () => config.value.provider === 'indexeddb' || config.value.url.length > 0
  )

  const connectSaved = async (): Promise<void> => {
    if (readRemoteDatabaseConfig() !== null && status.value === 'disconnected') {
      await connect()
    }
  }

  return {
    config,
    status,
    message,
    needsReload,
    isConfigured,
    connect,
    forget,
    connectSaved,
    copyToDatabase,
    copyFromDatabase,
    exportToFile,
    importFromFile
  }
})
