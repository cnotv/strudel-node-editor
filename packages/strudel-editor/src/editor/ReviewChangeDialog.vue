<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { Button } from '../components/ui/button'
import { countChangedLines, diffLines } from './codeDiff'
import type { StrudelPendingChange } from './types'

const props = defineProps<{
  change: StrudelPendingChange
}>()

const emit = defineEmits<{
  apply: []
  discard: []
}>()

const rows = computed(() => diffLines(props.change.beforeCode, props.change.afterCode))
const counts = computed(() => countChangedLines(rows.value))
const hasChanges = computed(() => props.change.beforeCode !== props.change.afterCode)

const dialog = useTemplateRef<HTMLElement>('dialog')
onMounted(() => dialog.value?.focus())
</script>

<template>
  <div class="review-change__backdrop" @click.self="emit('discard')">
    <div
      ref="dialog"
      class="review-change"
      role="dialog"
      aria-modal="true"
      :aria-label="`Review ${change.title}`"
      tabindex="-1"
      @keydown.esc.stop.prevent="emit('discard')"
    >
      <h2 class="review-change__title">{{ change.title }}</h2>
      <p class="review-change__summary" role="status">
        <template v-if="hasChanges">
          {{ counts.addedCount }} added, {{ counts.removedCount }} removed
        </template>
        <template v-else>No changes to the code.</template>
      </p>
      <div class="review-change__columns" aria-hidden="true">
        <span>Now</span>
        <span>After</span>
      </div>
      <div class="review-change__diff" role="table" aria-label="Lines that change">
        <div
          v-for="(row, index) in rows"
          :key="index"
          class="review-change__row"
          :class="`review-change__row--${row.kind}`"
          role="row"
        >
          <span class="review-change__number">{{ row.beforeNumber }}</span>
          <code class="review-change__text review-change__text--before">{{ row.beforeText }}</code>
          <span class="review-change__number">{{ row.afterNumber }}</span>
          <code class="review-change__text review-change__text--after">{{ row.afterText }}</code>
        </div>
      </div>
      <div class="review-change__actions">
        <Button variant="outline" @click="emit('discard')">Discard</Button>
        <Button :disabled="!hasChanges" @click="emit('apply')">Apply</Button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.review-change__backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 0.4);
}

.review-change {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  width: min(60rem, calc(100vw - var(--spacing-8)));
  max-height: calc(100dvh - var(--spacing-8));
  padding: var(--spacing-5);
  border-radius: var(--radius-lg);
  background: var(--color-background);
  color: var(--color-foreground);
  box-shadow: var(--shadow-lg);
  outline: none;
}

.review-change__title {
  margin: 0;
  font-size: var(--font-size-lg);
}

.review-change__summary {
  margin: 0;
  color: var(--color-muted-foreground);
  font-size: var(--font-size-sm);
}

.review-change__columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  color: var(--color-muted-foreground);
  font-size: var(--font-size-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.review-change__diff {
  min-height: 0;
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
}

.review-change__row {
  display: grid;
  grid-template-columns: var(--spacing-8) minmax(0, 1fr) var(--spacing-8) minmax(0, 1fr);
}

.review-change__number {
  padding: 0 var(--spacing-2);
  color: var(--color-muted-foreground);
  text-align: right;
}

.review-change__text {
  min-height: 1lh;
  padding: 0 var(--spacing-2);
  font: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.review-change__row--removed .review-change__text--before,
.review-change__row--changed .review-change__text--before {
  background: hsl(350deg 55% 65% / 0.28);
}

.review-change__row--added .review-change__text--after,
.review-change__row--changed .review-change__text--after {
  background: hsl(150deg 45% 60% / 0.28);
}

.review-change__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-2);
  padding-top: var(--spacing-2);
}
</style>
