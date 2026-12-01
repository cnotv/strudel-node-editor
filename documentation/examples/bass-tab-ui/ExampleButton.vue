<script setup lang="ts">
// A host's own button. The Bass tab hands it `variant`, `size`, `disabled`, `title` and
// `aria-pressed`, and listens to `click`.
defineProps<{ variant?: string; size?: string; disabled?: boolean }>()
</script>

<template>
  <button
    type="button"
    class="example-button"
    :class="{
      'example-button--filled': variant === 'default',
      'example-button--small': size === 'sm'
    }"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.example-button {
  padding: 0.4rem 0.9rem;
  border: 2px solid #ff7a59;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.example-button--filled {
  background: #ff7a59;
  color: #1b1b1b;
}

.example-button--small {
  padding: 0.25rem 0.7rem;
  font-size: 0.85em;
}
</style>
