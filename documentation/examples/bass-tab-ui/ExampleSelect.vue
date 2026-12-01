<script setup lang="ts">
// The audio input dropdown: `modelValue` is the chosen value, `options` is `{ value, label }`.
defineProps<{
  modelValue?: string
  options: { value: string; label: string }[]
  disabled?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <select
    class="example-select"
    :value="modelValue"
    :disabled="disabled"
    @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
  >
    <option v-for="option in options" :key="option.value" :value="option.value">
      {{ option.label }}
    </option>
  </select>
</template>

<style scoped>
.example-select {
  width: 100%;
  padding: 0.5rem 1rem;
  border: 2px solid #ff7a59;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.example-select option {
  color: #1b1b1b;
}
</style>
