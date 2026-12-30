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
