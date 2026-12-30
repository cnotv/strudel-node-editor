<script setup lang="ts">
import { computed } from 'vue'
import { describeNodeActivity, readNodeActivity } from '../nodeActivity'

const props = defineProps<{
  isPlaying: boolean
  isMuted: boolean
}>()

const state = computed(() => readNodeActivity(props.isPlaying, props.isMuted))
</script>

<template>
  <span
    :class="['strudel-flow-activity', `strudel-flow-activity--${state}`]"
    role="img"
    :aria-label="describeNodeActivity(state)"
    :title="describeNodeActivity(state)"
  />
</template>
