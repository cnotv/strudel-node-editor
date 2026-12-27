<script setup lang="ts">
defineProps<{
  title: string
  wide?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <div class="sets-dialog" @keydown.esc="emit('close')">
    <div
      :class="['sets-dialog__panel', { 'sets-dialog__panel--wide': wide }]"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
    >
      <h3 class="sets-dialog__title">{{ title }}</h3>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.sets-dialog {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-4);
  background: oklch(0% 0 0deg / 45%);
}

.sets-dialog__panel {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  box-sizing: border-box;
  width: min(32rem, 100%);
  max-height: 100%;
  padding: var(--spacing-4);
  overflow: auto;
  border: 1px solid oklch(0% 0 0deg / 25%);
  border-radius: 0.625rem;
  box-shadow: 0 0.375rem 0.625rem oklch(0% 0 0deg / 30%);
  background: oklch(82% 0.008 250deg);
  color: oklch(24% 0.01 280deg);
}

.sets-dialog__panel--wide {
  width: min(70rem, 100%);
}

.sets-dialog__title {
  margin: 0;
  font-size: var(--font-size-sm);
  letter-spacing: 0.25em;
  text-transform: uppercase;
}
</style>

<style>
.sets-dialog__panel .input {
  border-color: oklch(0% 0 0deg / 25%);
  background: oklch(24% 0.01 280deg);
  color: oklch(96% 0.01 90deg);
}
</style>
