<script setup lang="ts">
// The play and tuner buttons: a round button with an icon in its slot, lit while `active`.
defineProps<{ active?: boolean }>()
</script>

<template>
  <button
    type="button"
    class="example-icon-button"
    :class="{ 'example-icon-button--active': active }"
  >
    <slot />
  </button>
</template>

<style scoped>
.example-icon-button {
  display: inline-grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  border: 2px solid #ff7a59;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.example-icon-button--active {
  background: #ff7a59;
  color: #1b1b1b;
}
</style>
