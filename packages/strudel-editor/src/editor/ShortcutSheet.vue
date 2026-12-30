<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { formatShortcutKeys, STRUDEL_SHORTCUT_ROWS } from './shortcuts'

const emit = defineEmits<{
  close: []
}>()

const isMac = computed(() => /Mac|iPhone|iPad/.test(navigator.platform))
const groups = computed(() =>
  [...new Set(STRUDEL_SHORTCUT_ROWS.map(({ group }) => group))].map((group) => ({
    group,
    rows: STRUDEL_SHORTCUT_ROWS.filter((row) => row.group === group)
  }))
)

const sheet = useTemplateRef<HTMLElement>('sheet')
onMounted(() => sheet.value?.focus())
</script>

<template>
  <div class="shortcut-sheet__backdrop" @click.self="emit('close')">
    <div
      ref="sheet"
      class="shortcut-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      tabindex="-1"
      @keydown.esc.stop.prevent="emit('close')"
    >
      <h2 class="shortcut-sheet__title">Keyboard shortcuts</h2>
      <section v-for="{ group, rows } in groups" :key="group" class="shortcut-sheet__group">
        <h3 class="shortcut-sheet__group-title">{{ group }}</h3>
        <dl class="shortcut-sheet__rows">
          <div v-for="row in rows" :key="row.keys" class="shortcut-sheet__row">
            <dt>{{ row.description }}</dt>
            <dd>
              <kbd>{{ formatShortcutKeys(row.keys, isMac) }}</kbd>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  </div>
</template>

<style scoped>
.shortcut-sheet__backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 0.4);
}

.shortcut-sheet {
  width: min(32rem, calc(100vw - var(--spacing-8)));
  max-height: calc(100dvh - var(--spacing-8));
  overflow-y: auto;
  padding: var(--spacing-5);
  border-radius: var(--radius-lg);
  background: var(--color-background);
  color: var(--color-foreground);
  box-shadow: var(--shadow-lg);
  outline: none;
}

.shortcut-sheet__title {
  margin: 0 0 var(--spacing-4);
  font-size: var(--font-size-lg);
}

.shortcut-sheet__group-title {
  margin: var(--spacing-4) 0 var(--spacing-2);
  color: var(--color-playhead);
  font-size: var(--font-size-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.shortcut-sheet__rows {
  margin: 0;
}

.shortcut-sheet__row {
  display: flex;
  justify-content: space-between;
  gap: var(--spacing-4);
  padding: var(--spacing-1) 0;
  font-size: var(--font-size-sm);
}

.shortcut-sheet__row dd {
  margin: 0;
  color: var(--color-muted-foreground);
  white-space: nowrap;
}

kbd {
  font-family: var(--font-mono);
}
</style>
