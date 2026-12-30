<script setup lang="ts">
import { nextTick, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    isRenamable: boolean
    tag?: 'h3' | 'p'
    titleClass?: string
  }>(),
  { tag: 'h3', titleClass: 'strudel-flow-node__title' }
)

const emit = defineEmits<{
  rename: [text: string]
}>()

const isEditing = ref(false)
const draft = ref('')
const input = ref<HTMLInputElement | null>(null)

const startEditing = async (): Promise<void> => {
  if (!props.isRenamable) {
    return
  }
  draft.value = props.title
  isEditing.value = true
  await nextTick()
  input.value?.select()
}

const commit = (): void => {
  if (!isEditing.value) {
    return
  }
  isEditing.value = false
  emit('rename', draft.value)
}

const cancel = (): void => {
  isEditing.value = false
}
</script>

<template>
  <input
    v-if="isEditing"
    ref="input"
    v-model="draft"
    :class="[titleClass, 'strudel-flow-node__title-input', 'nodrag']"
    type="text"
    maxlength="40"
    :aria-label="`Rename ${title}`"
    @pointerdown.stop
    @keydown.enter.prevent="commit"
    @keydown.escape.stop.prevent="cancel"
    @keydown.stop
    @blur="commit"
  />
  <component :is="tag" v-else :class="titleClass" @dblclick.stop="startEditing">{{
    title
  }}</component>
</template>
