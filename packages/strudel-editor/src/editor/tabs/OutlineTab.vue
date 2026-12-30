<script setup lang="ts">
import { Volume2, VolumeX } from 'lucide-vue-next'
import IconButton from '../../components/IconButton.vue'
import type { StrudelCodeBlock } from '../types'

defineProps<{
  blocks: StrudelCodeBlock[]
}>()

const emit = defineEmits<{
  jump: [block: StrudelCodeBlock]
  toggleMute: [block: StrudelCodeBlock]
}>()
</script>

<template>
  <div class="strudel-outline">
    <h2 class="strudel-outline__heading">Outline</h2>
    <p v-if="blocks.length === 0" class="strudel-outline__empty">
      No patterns yet. A line that starts with <code>$:</code> or a name and a colon begins one.
    </p>
    <ol v-else class="strudel-outline__list">
      <li
        v-for="block in blocks"
        :key="block.startLine"
        class="strudel-outline__item"
        :class="{ 'strudel-outline__item--muted': block.isMuted }"
      >
        <button
          type="button"
          class="strudel-outline__jump"
          :title="`Go to line ${block.startLine}`"
          :aria-label="`Go to ${block.label}, line ${block.startLine}`"
          @click="emit('jump', block)"
        >
          <span class="strudel-outline__label">{{ block.label }}</span>
          <span class="strudel-outline__line">{{ block.startLine }}</span>
        </button>
        <IconButton
          size="sm"
          variant="ghost"
          :active="block.isMuted"
          :title="block.isMuted ? 'Unmute' : 'Mute'"
          :aria-label="`${block.isMuted ? 'Unmute' : 'Mute'} ${block.label}`"
          :aria-pressed="block.isMuted"
          @click="emit('toggleMute', block)"
        >
          <VolumeX v-if="block.isMuted" aria-hidden="true" />
          <Volume2 v-else aria-hidden="true" />
        </IconButton>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.strudel-outline {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
  font-size: var(--font-size-md);
}

.strudel-outline__heading {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 700;
}

.strudel-outline__empty {
  margin: 0;
  color: var(--color-muted-foreground);
}

.strudel-outline__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.strudel-outline__item {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
}

.strudel-outline__item--muted .strudel-outline__label {
  color: var(--color-muted-foreground);
  text-decoration: line-through;
}

.strudel-outline__jump {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-1) var(--spacing-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.strudel-outline__jump:hover {
  background: var(--color-muted);
}

.strudel-outline__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.strudel-outline__line {
  color: var(--color-muted-foreground);
  font-size: var(--font-size-xs);
}
</style>
