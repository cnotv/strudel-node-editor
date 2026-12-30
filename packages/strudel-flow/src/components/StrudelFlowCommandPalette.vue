<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { searchPaletteCommands } from '../commandPalette/searchCommands'
import { usePaletteRegistry } from '../commandPalette/usePaletteRegistry'

const { commands, isOpen, initialQuery, close, toggle } = usePaletteRegistry()

const query = ref('')
const highlightedIndex = ref(0)
const searchField = ref<HTMLInputElement | null>(null)

const results = computed(() => searchPaletteCommands(commands.value, query.value))

watch(isOpen, (open) => {
  if (open) {
    query.value = initialQuery.value
    highlightedIndex.value = 0
    void nextTick(() => searchField.value?.focus())
  }
})

watch(query, () => {
  highlightedIndex.value = 0
})

const moveHighlight = (step: number): void => {
  const count = results.value.length
  if (count > 0) {
    highlightedIndex.value = (highlightedIndex.value + step + count) % count
  }
}

const runCommand = (index: number): void => {
  const command = results.value[index]
  if (command !== undefined) {
    close()
    command.run()
  }
}

const KEY_ACTIONS: Record<string, (event: KeyboardEvent) => void> = {
  ArrowDown: () => moveHighlight(1),
  ArrowUp: () => moveHighlight(-1),
  Enter: () => runCommand(highlightedIndex.value),
  Escape: () => close()
}

const onFieldKeydown = (event: KeyboardEvent): void => {
  const action = KEY_ACTIONS[event.key]
  if (action !== undefined) {
    event.preventDefault()
    action(event)
  }
}

const isToggleShortcut = (event: KeyboardEvent): boolean =>
  (event.metaKey || event.ctrlKey) &&
  !event.shiftKey &&
  !event.altKey &&
  event.key.toLowerCase() === 'k'

const onWindowKeydown = (event: KeyboardEvent): void => {
  if (isToggleShortcut(event)) {
    event.preventDefault()
    toggle()
  }
}

onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))
</script>

<template>
  <div v-if="isOpen" class="strudel-flow-palette-backdrop nodrag" @mousedown.self="close">
    <div class="strudel-flow-palette" role="dialog" aria-modal="true" aria-label="Command palette">
      <input
        ref="searchField"
        v-model="query"
        class="strudel-flow-palette__field"
        type="text"
        placeholder="Search nodes and commands"
        aria-label="Search commands"
        aria-controls="strudel-flow-palette-results"
        spellcheck="false"
        autocomplete="off"
        @keydown="onFieldKeydown"
      />
      <ul
        id="strudel-flow-palette-results"
        class="strudel-flow-palette__results"
        role="listbox"
        aria-label="Commands"
      >
        <li
          v-for="(command, index) in results"
          :key="command.id"
          role="option"
          :aria-selected="index === highlightedIndex"
          :class="[
            'strudel-flow-palette__item',
            { 'strudel-flow-palette__item--active': index === highlightedIndex }
          ]"
          @mousemove="highlightedIndex = index"
          @click="runCommand(index)"
        >
          <span class="strudel-flow-palette__title">{{ command.title }}</span>
          <span v-if="command.detail" class="strudel-flow-palette__detail">
            {{ command.detail }}
          </span>
          <span class="strudel-flow-palette__group">{{ command.group }}</span>
        </li>
        <li v-if="results.length === 0" class="strudel-flow-palette__empty">No matches</li>
      </ul>
    </div>
  </div>
</template>

<style>
.strudel-flow-palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12%;
  background: color-mix(
    in srgb,
    var(--sf-card-foreground, var(--color-foreground)) 18%,
    transparent
  );
}

.strudel-flow-palette {
  display: flex;
  flex-direction: column;
  width: min(32rem, 92%);
  max-height: 24rem;
  overflow: hidden;
  border: 1px solid var(--sf-border, var(--color-border));
  border-radius: var(--radius-lg);
  background: var(--sf-card, var(--color-background));
  color: var(--sf-card-foreground, var(--color-foreground));
  font-size: var(--font-size-base);
  box-shadow: var(--sf-shadow, var(--shadow-lg));
}

.strudel-flow-palette__field {
  padding: var(--spacing-3) var(--spacing-4);
  border: 0;
  border-bottom: 1px solid var(--sf-border, var(--color-border));
  background: transparent;
  color: inherit;
  font: inherit;
  outline: none;
}

.strudel-flow-palette__results {
  margin: 0;
  padding: var(--spacing-1);
  overflow-y: auto;
  list-style: none;
}

.strudel-flow-palette__item {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  border-radius: var(--radius-md);
  cursor: pointer;
}

.strudel-flow-palette__item--active {
  background: var(--sf-accent-soft, var(--color-muted));
}

.strudel-flow-palette__title {
  font-weight: 600;
}

.strudel-flow-palette__detail,
.strudel-flow-palette__group,
.strudel-flow-palette__empty {
  color: var(--sf-muted-foreground, var(--color-muted-foreground));
  font-size: var(--font-size-sm);
}

.strudel-flow-palette__group {
  margin-left: auto;
}

.strudel-flow-palette__empty {
  padding: var(--spacing-3);
}
</style>
