export type RemoteDatabaseProvider = 'indexeddb' | 'firebase' | 'supabase' | 'rest'

export interface RemoteDatabaseConfig {
  provider: RemoteDatabaseProvider
  url: string
  authToken: string
  namespace: string
}

export interface RemoteDatabaseClient {
  readAll: () => Promise<Record<string, string>>
  write: (key: string, value: string | null) => Promise<void>
}

export type FetchFunction = (input: string, init?: RequestInit) => Promise<Response>

export interface SyncResult {
  pulledKeys: string[]
  pushedKeys: string[]
}
