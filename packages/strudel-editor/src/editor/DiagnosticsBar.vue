<script setup lang="ts">
import { computed } from 'vue'
import { Sparkles } from 'lucide-vue-next'
import { Button } from '../components/ui/button'
import { describeDiagnostics } from './diagnosticsMessage'
import type { StrudelCodeDiagnostic } from './types'

const props = defineProps<{
  diagnostics: StrudelCodeDiagnostic[]
  /** What the last run reported, which has no position in the code; empty when it ran. */
  evaluationError: string
}>()

const emit = defineEmits<{ goto: [diagnostic: StrudelCodeDiagnostic]; fix: [] }>()

const message = computed(() => describeDiagnostics(props.diagnostics, props.evaluationError))
</script>

<template>
  <div v-if="message.length > 0" class="strudel-diagnostics" role="alert">
    <p class="strudel-diagnostics__message">{{ message }}</p>
    <Button
      v-if="diagnostics.length > 0"
      variant="ghost"
      size="sm"
      @click="emit('goto', diagnostics[0])"
    >
      Go to line
    </Button>
    <Button size="sm" @click="emit('fix')">
      <Sparkles aria-hidden="true" />
      Fix with AI
    </Button>
  </div>
</template>

<style scoped>
.strudel-diagnostics {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-1) var(--spacing-3);
  border: var(--spacing-px) solid var(--color-destructive);
  border-radius: var(--radius-md);
  color: var(--color-destructive);
  font-size: var(--font-size-sm);
}

.strudel-diagnostics__message {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
