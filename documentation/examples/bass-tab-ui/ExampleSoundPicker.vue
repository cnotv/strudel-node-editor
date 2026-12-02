<script setup lang="ts">
// The synth instrument: `modelValue` is the sound's name, `groups` lists the sounds under headings.
defineProps<{
  label: string
  modelValue: string
  groups: { label: string; samples: { value: string; label: string }[] }[]
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <select
    class="example-sound-picker"
    :aria-label="label"
    :value="modelValue"
    @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
  >
    <option :value="modelValue">{{ modelValue }}</option>
    <optgroup v-for="group in groups" :key="group.label" :label="group.label">
      <option v-for="sample in group.samples" :key="sample.value" :value="sample.value">
        {{ sample.label }}
      </option>
    </optgroup>
  </select>
</template>

<style scoped>
.example-sound-picker {
  padding: 0.25rem 0.75rem;
  border: 2px solid #ff7a59;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.example-sound-picker option,
.example-sound-picker optgroup {
  color: #1b1b1b;
}
</style>
