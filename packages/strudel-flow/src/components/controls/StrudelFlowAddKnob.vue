<script setup lang="ts">
import { ref } from 'vue'
import '../../styles/machineFaceplate.scss'

defineProps<{
  choices: { name: string; label: string }[]
  small?: boolean
}>()

const emit = defineEmits<{
  add: [name: string]
}>()

const isOpen = ref(false)

const onChoose = (name: string): void => {
  isOpen.value = false
  emit('add', name)
}
</script>

<template>
  <div
    v-if="choices.length > 0"
    :class="['strudel-flow-add-knob', { 'strudel-flow-add-knob--small': small }]"
  >
    <button
      type="button"
      class="strudel-flow-add-knob__slot nodrag"
      aria-label="Add a knob"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      +
    </button>
    <ul v-if="isOpen" class="strudel-flow-add-knob__menu nodrag" role="menu">
      <li v-for="choice in choices" :key="choice.name" role="none">
        <button
          type="button"
          role="menuitem"
          class="strudel-flow-add-knob__choice"
          @click="onChoose(choice.name)"
        >
          {{ choice.label }}
        </button>
      </li>
    </ul>
  </div>
</template>
