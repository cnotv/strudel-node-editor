<script setup lang="ts">
// The gate and delay sliders. The Bass tab speaks in one number lists, `[85]`, so this turns a
// plain range input into that and back.
defineProps<{ modelValue?: number[]; min?: number; max?: number; step?: number; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: number[]] }>()
</script>

<template>
  <input
    class="example-slider"
    type="range"
    :value="modelValue?.[0]"
    :min="min"
    :max="max"
    :step="step"
    :aria-label="label"
    @input="emit('update:modelValue', [Number(($event.target as HTMLInputElement).value)])"
  />
</template>

<style scoped>
.example-slider {
  width: 100%;
  accent-color: #ff7a59;
}
</style>
