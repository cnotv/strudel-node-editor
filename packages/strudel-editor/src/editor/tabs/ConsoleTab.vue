<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Input } from '../../components/ui/input'
import { countLogLevels, filterLogEntries } from '../consoleFilter'
import type { StrudelLogEntry, StrudelLogLevel } from '../types'

const LEVELS: { level: StrudelLogLevel; label: string }[] = [
  { level: 'info', label: 'Info' },
  { level: 'warn', label: 'Warn' },
  { level: 'error', label: 'Error' }
]

const props = defineProps<{
  logEntries: StrudelLogEntry[]
}>()

const emit = defineEmits<{
  clear: []
}>()

const scrollContainer = ref<HTMLElement | null>(null)
const hiddenLevels = ref<StrudelLogLevel[]>([])
const searchText = ref('')

const levelCounts = computed(() => countLogLevels(props.logEntries))
const shownEntries = computed(() =>
  filterLogEntries(props.logEntries, hiddenLevels.value, searchText.value)
)
const hasActiveFilter = computed(
  () => hiddenLevels.value.length > 0 || searchText.value.trim() !== ''
)

const toggleLevel = (level: StrudelLogLevel): void => {
  hiddenLevels.value = hiddenLevels.value.includes(level)
    ? hiddenLevels.value.filter((hiddenLevel) => hiddenLevel !== level)
    : [...hiddenLevels.value, level]
}

const onCopy = (): void => {
  void navigator.clipboard.writeText(shownEntries.value.map(({ message }) => message).join('\n'))
}

watch(
  () => shownEntries.value.length,
  async () => {
    await nextTick()
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight
    }
  }
)

const onClear = (): void => {
  emit('clear')
}
</script>

<template>
  <div class="strudel-console">
    <div class="strudel-console__toolbar">
      <div class="strudel-console__levels" role="group" aria-label="Show levels">
        <button
          v-for="{ level, label } in LEVELS"
          :key="level"
          type="button"
          class="strudel-console__level"
          :class="`strudel-console__level--${level}`"
          :aria-pressed="!hiddenLevels.includes(level)"
          @click="toggleLevel(level)"
        >
          {{ label }} {{ levelCounts[level] }}
        </button>
      </div>
      <Input
        v-model="searchText"
        class="strudel-console__search"
        placeholder="Search"
        aria-label="Search the console"
      />
      <button class="strudel-console__action" type="button" @click="onCopy">Copy</button>
      <button class="strudel-console__action strudel-console__clear" type="button" @click="onClear">
        Clear
      </button>
    </div>
    <div ref="scrollContainer" class="strudel-console__output">
      <p
        v-for="entry in shownEntries"
        :key="entry.id"
        class="strudel-console__line"
        :class="`strudel-console__line--${entry.level}`"
      >
        {{ entry.message }}
      </p>
      <p v-if="logEntries.length === 0" class="strudel-console__placeholder">
        Console output appears here when you play or evaluate patterns.
      </p>
      <p
        v-else-if="shownEntries.length === 0 && hasActiveFilter"
        class="strudel-console__placeholder"
      >
        No lines match the filter.
      </p>
    </div>
  </div>
</template>

<style scoped>
.strudel-console {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.strudel-console__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-2);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.strudel-console__levels {
  display: flex;
  gap: var(--spacing-1);
  margin-inline-end: auto;
}

.strudel-console__level {
  padding: var(--spacing-1) var(--spacing-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-background);
  color: var(--color-muted-foreground);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.strudel-console__level[aria-pressed='true'] {
  background: var(--color-muted);
  color: var(--color-foreground);
}

.strudel-console__search {
  width: 9rem;
}

.strudel-console__action {
  padding: var(--spacing-1) var(--spacing-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  color: var(--color-foreground);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.strudel-console__output {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-2);
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.strudel-console__line {
  margin: 0;
  padding: var(--spacing-1) 0;
}

.strudel-console__line--error {
  color: #dc2626;
}

.strudel-console__line--warn {
  color: #d97706;
}

.strudel-console__line--info {
  color: var(--color-foreground);
}

.strudel-console__placeholder {
  color: var(--color-muted-foreground);
  font-style: italic;
}
</style>
