<script setup lang="ts">
import { ref } from 'vue'
import { X } from 'lucide-vue-next'
import type { StrudelFlowNodePreset } from '../types'

defineProps<{
  presets: StrudelFlowNodePreset[]
}>()

const emit = defineEmits<{
  apply: [preset: StrudelFlowNodePreset]
  save: [name: string]
  remove: [name: string]
}>()

const draftName = ref('')

const onSave = (): void => {
  if (draftName.value.trim() === '') {
    return
  }
  emit('save', draftName.value)
  draftName.value = ''
}
</script>

<template>
  <div class="strudel-flow-presets" role="group" aria-label="Presets">
    <p class="strudel-flow-presets__heading">Presets</p>
    <ul v-if="presets.length > 0" class="strudel-flow-presets__list">
      <li v-for="preset in presets" :key="preset.name" class="strudel-flow-presets__row">
        <button
          type="button"
          class="strudel-flow-node__menu-item strudel-flow-presets__apply"
          role="menuitem"
          @pointerdown.stop
          @click.stop="emit('apply', preset)"
        >
          {{ preset.name }}
        </button>
        <button
          type="button"
          class="strudel-flow-presets__remove"
          :aria-label="`Delete preset ${preset.name}`"
          :title="`Delete preset ${preset.name}`"
          @pointerdown.stop
          @click.stop="emit('remove', preset.name)"
        >
          <X aria-hidden="true" />
        </button>
      </li>
    </ul>
    <form class="strudel-flow-presets__form" @submit.prevent="onSave" @keydown.stop>
      <input
        v-model="draftName"
        class="strudel-flow-presets__name"
        type="text"
        maxlength="40"
        placeholder="Save these settings as"
        aria-label="Preset name"
        @pointerdown.stop
      />
      <button type="submit" class="strudel-flow-presets__save" @pointerdown.stop>Save</button>
    </form>
  </div>
</template>
