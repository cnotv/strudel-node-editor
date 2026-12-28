<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import type { StrudelFlowPartGroup } from '../types'

defineProps<{
  group: StrudelFlowPartGroup
  isOpen: boolean
}>()

const emit = defineEmits<{
  toggle: [groupId: string]
}>()
</script>

<template>
  <div
    class="strudel-flow-part-group nodrag"
    :class="{ 'strudel-flow-part-group--open': isOpen }"
    role="group"
    :aria-label="`Part ${group.name}`"
  >
    <Handle
      v-if="!isOpen"
      type="target"
      :position="Position.Left"
      class="strudel-flow-node__handle strudel-flow-node__handle--input"
    />
    <div class="strudel-flow-part-group__text">
      <span class="strudel-flow-part-group__name">{{ group.name }}</span>
      <span v-if="!isOpen" class="strudel-flow-part-group__chain">
        {{ group.titles.join(', ') }}
      </span>
      <span v-else class="strudel-flow-part-group__chain"
        >{{ group.titles.length }} {{ group.titles.length === 1 ? 'node' : 'nodes' }}</span
      >
    </div>
    <button
      type="button"
      class="strudel-flow-part-group__toggle"
      :aria-expanded="isOpen"
      @click="emit('toggle', group.id)"
    >
      {{ isOpen ? 'Close' : 'Open' }}
    </button>
    <Handle
      v-if="!isOpen"
      type="source"
      :position="Position.Right"
      class="strudel-flow-node__handle strudel-flow-node__handle--output"
    />
  </div>
</template>
