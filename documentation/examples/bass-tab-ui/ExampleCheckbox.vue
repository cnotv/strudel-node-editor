<script setup lang="ts">
// The All frets and MIDI options of the advanced tab.
defineProps<{ modelValue?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <input
    class="example-checkbox"
    type="checkbox"
    :checked="modelValue"
    @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
  />
</template>

<style scoped>
.example-checkbox {
  width: 1.2rem;
  height: 1.2rem;
  accent-color: #ff7a59;
}
</style>
