<script setup lang="ts">
import { Button } from '../components/ui/button'
import { useToasts } from './useToasts'

const { toasts, runToastAction } = useToasts()
</script>

<template>
  <div class="toast-stack" role="status" aria-live="polite">
    <div v-for="toast in toasts" :key="toast.id" class="toast-stack__toast">
      <span class="toast-stack__message">{{ toast.message }}</span>
      <Button
        v-if="toast.actionLabel !== undefined"
        size="sm"
        variant="ghost"
        class="toast-stack__action"
        @click="runToastAction(toast.id)"
      >
        {{ toast.actionLabel }}
      </Button>
    </div>
  </div>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  inset-block-end: var(--spacing-4);
  inset-inline-end: var(--spacing-4);
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  max-width: min(22rem, calc(100vw - var(--spacing-8)));
  pointer-events: none;
}

.toast-stack__toast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  padding: var(--spacing-3) var(--spacing-4);
  border-radius: var(--radius-lg);
  background: var(--color-foreground);
  color: var(--color-background);
  font-size: var(--font-size-sm);
  box-shadow: var(--shadow-lg);
  pointer-events: auto;
}

.toast-stack__action {
  color: inherit;
  font-weight: 600;
}
</style>
