<script setup lang="ts">
import { createStrudelFlowStarterRacks } from '../starterRacks'
import type { StrudelFlowRack } from '../sets/types'

const emit = defineEmits<{
  pick: [rack: StrudelFlowRack]
}>()

const starters = createStrudelFlowStarterRacks()
</script>

<template>
  <section class="strudel-flow-starters" aria-label="Start with a patch">
    <h2 class="strudel-flow-starters__title">The canvas is empty</h2>
    <p class="strudel-flow-starters__hint">Start from a patch, or press Space to add a node.</p>
    <div class="strudel-flow-starters__choices">
      <button
        v-for="starter in starters"
        :key="starter.id"
        type="button"
        class="strudel-flow-starters__choice"
        @click="emit('pick', starter)"
      >
        {{ starter.name }}
      </button>
    </div>
  </section>
</template>
