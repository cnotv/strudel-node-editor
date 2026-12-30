<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

const props = defineProps<{
  name: string
  /** True once the code differs from the loaded song. */
  isEdited: boolean
  /** When the song was last saved from here, as a short clock time; empty until the first save. */
  savedAtLabel: string
}>()

const emit = defineEmits<{
  /** Save the code under the song's own name. */
  save: []
  /** Save the code under a new name. */
  rename: [name: string]
}>()

const isRenaming = ref(false)
const draftName = ref('')
const nameField = useTemplateRef<{ $el: HTMLInputElement }>('nameField')

const statusLabel = computed(() => {
  if (props.isEdited) {
    return 'Edited'
  }
  return props.savedAtLabel === '' ? '' : `Saved ${props.savedAtLabel}`
})

const startRenaming = async (): Promise<void> => {
  draftName.value = props.name
  isRenaming.value = true
  await nextTick()
  nameField.value?.$el.select()
}

const finishRenaming = (): void => {
  const trimmedName = draftName.value.trim()
  isRenaming.value = false
  if (trimmedName.length > 0 && trimmedName !== props.name) {
    emit('rename', trimmedName)
  }
}
</script>

<template>
  <div class="song-title">
    <Input
      v-if="isRenaming"
      ref="nameField"
      v-model="draftName"
      class="song-title__field"
      aria-label="Song name"
      @keydown.enter.prevent="finishRenaming"
      @keydown.esc.prevent="isRenaming = false"
      @blur="isRenaming = false"
    />
    <button
      v-else
      type="button"
      class="song-title__name"
      :title="`Rename ${name}`"
      @click="startRenaming"
    >
      {{ name }}
    </button>
    <span v-if="statusLabel !== ''" class="song-title__status" :data-edited="isEdited">
      {{ statusLabel }}
    </span>
    <Button
      v-if="isEdited"
      size="sm"
      variant="ghost"
      class="song-title__save"
      @click="emit('save')"
    >
      Save
    </Button>
  </div>
</template>

<style scoped>
.song-title {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  min-width: 0;
  font-size: var(--font-size-sm);
}

.song-title__name {
  overflow: hidden;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-foreground);
  font: inherit;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: text;
}

.song-title__status {
  color: var(--color-muted-foreground);
  white-space: nowrap;
}

.song-title__status[data-edited='true']::before {
  content: '';
  display: inline-block;
  width: 0.5rem;
  height: 0.5rem;
  margin-inline-end: var(--spacing-1);
  border-radius: var(--radius-full);
  background: var(--color-playhead);
}

.song-title__field {
  width: 12rem;
}
</style>
