<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref } from 'vue'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import {
  STRUDEL_AI_DEFAULT_COMPOSE_MODEL,
  STRUDEL_AI_DEFAULT_SOUND_MODEL,
  STRUDEL_AI_FALLBACK_MODEL_OPTIONS
} from '../ai/config'
import { loadOpenRouterModels } from '../ai/openRouterModels'
import { useAiSettings } from '../ai/useAiSettings'
import { useRemoteDatabase } from '../useRemoteDatabase'
import type { OpenRouterModelOption } from '../ai/types'

const aiSettings = useAiSettings()
const { apiKey, composeModel, soundModel } = storeToRefs(aiSettings)

const remoteDatabase = useRemoteDatabase()
const {
  config: databaseConfig,
  status: databaseStatus,
  message: databaseMessage,
  needsReload,
  isConfigured: isDatabaseConfigured
} = storeToRefs(remoteDatabase)

const importInput = ref<HTMLInputElement | null>(null)

const onImportChosen = async (): Promise<void> => {
  const [file] = [...(importInput.value?.files ?? [])]
  if (file) {
    await remoteDatabase.importFromFile(file)
  }
  if (importInput.value) {
    importInput.value.value = ''
  }
}

const databaseProviders: {
  value: 'indexeddb' | 'firebase' | 'supabase' | 'rest'
  label: string
}[] = [
  { value: 'indexeddb', label: 'IndexedDB (this browser)' },
  { value: 'firebase', label: 'Firebase Realtime Database' },
  { value: 'supabase', label: 'Supabase' },
  { value: 'rest', label: 'REST JSON endpoint' }
]

const modelOptions = ref<OpenRouterModelOption[]>(STRUDEL_AI_FALLBACK_MODEL_OPTIONS)
const modelFilter = ref('')
const modelsLoading = ref(false)
const modelsError = ref('')

const matchesModelFilter = (option: OpenRouterModelOption, filter: string): boolean =>
  option.label.toLowerCase().includes(filter) || option.value.toLowerCase().includes(filter)

// A model saved before this list loaded still needs a label, so it is kept even when it is not
// among the options yet.
const withSelectedModels = (options: OpenRouterModelOption[]): OpenRouterModelOption[] => {
  const selectedModels = [...new Set([composeModel.value, soundModel.value])]
  const missingModels = selectedModels
    .filter((value) => value.length > 0 && !options.some((option) => option.value === value))
    .map((value) => ({ value, label: value }))
  return [...missingModels, ...options]
}

const filteredModelOptions = computed(() => {
  const filter = modelFilter.value.trim().toLowerCase()
  const options = withSelectedModels(modelOptions.value)
  return filter.length === 0
    ? options
    : options.filter(
        (option) =>
          matchesModelFilter(option, filter) ||
          option.value === composeModel.value ||
          option.value === soundModel.value
      )
})

const readLoadedModels = (options: OpenRouterModelOption[]): void => {
  if (options.length === 0) {
    modelsError.value = 'Could not load all models. Showing the defaults.'
    return
  }
  modelOptions.value = options
  const knownModels = new Set(options.map(({ value }) => value))
  if (!knownModels.has(composeModel.value)) {
    composeModel.value = STRUDEL_AI_DEFAULT_COMPOSE_MODEL
  }
  if (!knownModels.has(soundModel.value)) {
    soundModel.value = STRUDEL_AI_DEFAULT_SOUND_MODEL
  }
}

const loadModels = async (): Promise<void> => {
  modelsLoading.value = true
  modelsError.value = ''
  try {
    readLoadedModels(await loadOpenRouterModels())
  } catch {
    modelsError.value = 'Could not load all models. Showing the defaults.'
  } finally {
    modelsLoading.value = false
  }
}

onMounted(() => {
  void loadModels()
})

const theme = ref<'light' | 'dark'>('dark')
const panelPosition = ref<'bottom' | 'right'>('bottom')
const autoStart = ref(false)
const showLineNumbers = ref(true)
const enableAutoComplete = ref(true)

const themes: { value: 'light' | 'dark'; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' }
]

const positions: { value: 'bottom' | 'right'; label: string }[] = [
  { value: 'bottom', label: 'Bottom' },
  { value: 'right', label: 'Right' }
]
</script>

<template>
  <div class="strudel-settings">
    <section class="strudel-settings__field" aria-label="AI">
      <h3 class="strudel-settings__label">AI</h3>
      <Input
        v-model="apiKey"
        type="password"
        autocomplete="off"
        placeholder="OpenRouter key"
        aria-label="OpenRouter key"
      />
      <p class="strudel-settings__hint">
        The key is kept only in this browser's local storage, on this device. It is sent to
        OpenRouter and nowhere else.
      </p>
      <div class="strudel-settings__actions">
        <Button
          variant="outline"
          size="sm"
          :disabled="apiKey.length === 0"
          @click="aiSettings.forgetApiKey"
        >
          Forget key
        </Button>
      </div>
      <Input
        v-model="modelFilter"
        autocomplete="off"
        placeholder="Filter models"
        aria-label="Filter models"
      />
      <span class="strudel-settings__hint">Compose model</span>
      <Select v-model="composeModel" :options="filteredModelOptions" />
      <span class="strudel-settings__hint">Sound model, for the Synth tab's AI tone</span>
      <Select v-model="soundModel" :options="filteredModelOptions" />
      <p v-if="modelsLoading" class="strudel-settings__hint" role="status">Loading all models...</p>
      <p v-else-if="modelsError" class="strudel-settings__hint" role="status">
        {{ modelsError }}
      </p>
      <p v-else class="strudel-settings__hint" role="status">
        {{ modelOptions.length }} models available.
      </p>
    </section>

    <section class="strudel-settings__field" aria-label="Database">
      <h3 class="strudel-settings__label">Database</h3>
      <p class="strudel-settings__hint">
        Optional. Everything is kept in this browser's local storage; connect IndexedDB in this
        browser, or a database of your own, to also keep a copy there. Your OpenRouter key is never
        copied.
      </p>
      <Select v-model="databaseConfig.provider" :options="databaseProviders" />
      <Input
        v-if="databaseConfig.provider !== 'indexeddb'"
        v-model="databaseConfig.url"
        autocomplete="off"
        placeholder="Database URL"
        aria-label="Database URL"
      />
      <Input
        v-model="databaseConfig.namespace"
        autocomplete="off"
        placeholder="Namespace (optional)"
        aria-label="Database namespace"
      />
      <Input
        v-if="databaseConfig.provider !== 'indexeddb'"
        v-model="databaseConfig.authToken"
        type="password"
        autocomplete="off"
        placeholder="Access token (optional)"
        aria-label="Database access token"
      />
      <div class="strudel-settings__actions">
        <Button
          variant="outline"
          size="sm"
          :disabled="!isDatabaseConfigured || databaseStatus === 'connecting'"
          @click="remoteDatabase.connect"
        >
          Connect
        </Button>
        <Button variant="outline" size="sm" @click="remoteDatabase.forget">Disconnect</Button>
      </div>
      <div class="strudel-settings__actions">
        <Button
          variant="outline"
          size="sm"
          :disabled="!isDatabaseConfigured"
          @click="remoteDatabase.copyToDatabase"
        >
          Copy local to database
        </Button>
        <Button
          variant="outline"
          size="sm"
          :disabled="!isDatabaseConfigured"
          @click="remoteDatabase.copyFromDatabase"
        >
          Copy database to local
        </Button>
      </div>
      <div class="strudel-settings__actions">
        <Button variant="outline" size="sm" @click="remoteDatabase.exportToFile">
          Export saved data
        </Button>
        <Button variant="outline" size="sm" @click="importInput?.click()">
          Import saved data
        </Button>
        <input
          ref="importInput"
          type="file"
          accept="application/json,.json"
          class="strudel-settings__file"
          aria-label="Import saved data file"
          @change="onImportChosen"
        />
      </div>
      <p class="strudel-settings__hint" role="status">
        {{ databaseStatus === 'connected' ? 'Connected. ' : '' }}{{ databaseMessage }}
        {{ needsReload ? 'Reload the page to use the copied entries.' : '' }}
      </p>
    </section>

    <div class="strudel-settings__field">
      <label class="strudel-settings__label">Theme</label>
      <div class="strudel-settings__options">
        <button
          v-for="option in themes"
          :key="option.value"
          class="strudel-settings__option"
          :class="{ 'strudel-settings__option--active': theme === option.value }"
          type="button"
          @click="theme = option.value"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <div class="strudel-settings__field">
      <label class="strudel-settings__label">Panel position</label>
      <div class="strudel-settings__options">
        <button
          v-for="option in positions"
          :key="option.value"
          class="strudel-settings__option"
          :class="{ 'strudel-settings__option--active': panelPosition === option.value }"
          type="button"
          @click="panelPosition = option.value"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <div class="strudel-settings__field">
      <label class="strudel-settings__label">Playback</label>
      <div class="strudel-settings__checkboxes">
        <label class="strudel-settings__checkbox">
          <input v-model="autoStart" type="checkbox" />
          Auto-start pattern on change
        </label>
      </div>
    </div>

    <div class="strudel-settings__field">
      <label class="strudel-settings__label">Editor</label>
      <div class="strudel-settings__checkboxes">
        <label class="strudel-settings__checkbox">
          <input v-model="showLineNumbers" type="checkbox" />
          Show line numbers
        </label>
        <label class="strudel-settings__checkbox">
          <input v-model="enableAutoComplete" type="checkbox" />
          Enable auto-complete
        </label>
      </div>
    </div>

    <div class="strudel-settings__field">
      <label class="strudel-settings__label">Audio</label>
      <p class="strudel-settings__hint">
        Audio device and engine target settings are managed by the browser and Strudel engine.
      </p>
    </div>
  </div>
</template>

<style scoped>
.strudel-settings {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  padding: var(--spacing-4);
}

.strudel-settings__field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.strudel-settings__label {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-muted-foreground);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.strudel-settings__options {
  display: flex;
  gap: var(--spacing-1);
}

.strudel-settings__option {
  padding: var(--spacing-1) var(--spacing-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  color: var(--color-foreground);
  font-size: var(--font-size-md);
  cursor: pointer;
}

.strudel-settings__option--active {
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  border-color: var(--color-primary);
}

.strudel-settings__checkboxes {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.strudel-settings__checkbox {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  font-size: var(--font-size-md);
  cursor: pointer;
}

.strudel-settings__checkbox input {
  accent-color: var(--color-primary);
}

.strudel-settings__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
}

.strudel-settings__file {
  display: none;
}

.strudel-settings__hint {
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
  margin: 0;
}
</style>
