<script setup lang="ts">
import { computed } from 'vue'
import { Headphones, Volume2, VolumeX } from 'lucide-vue-next'

const props = defineProps<{
  /** What the buttons name: the instrument's title or its lane's name. */
  title: string
  isMuted: boolean
  isSoloed: boolean
  /** False for a node that only plays through another, which has no mute of its own. */
  canMute: boolean
  canSolo: boolean
  /** The class the host gives its own buttons, so the node and the timeline each look native. */
  buttonClass: string
}>()

const emit = defineEmits<{
  solo: []
  mute: []
}>()

const soloLabel = computed(() => `${props.isSoloed ? 'End solo of' : 'Solo'} ${props.title}`)
const muteLabel = computed(() => `${props.isMuted ? 'Unmute' : 'Mute'} ${props.title}`)
</script>

<template>
  <button
    v-if="canSolo"
    type="button"
    :class="[buttonClass, 'nodrag']"
    :title="soloLabel"
    :aria-label="soloLabel"
    :aria-pressed="isSoloed"
    @pointerdown.stop
    @click.stop="emit('solo')"
  >
    <Headphones aria-hidden="true" />
  </button>
  <button
    v-if="canMute"
    type="button"
    :class="[buttonClass, 'nodrag']"
    :title="muteLabel"
    :aria-label="muteLabel"
    :aria-pressed="isMuted"
    @pointerdown.stop
    @click.stop="emit('mute')"
  >
    <VolumeX v-if="isMuted" aria-hidden="true" />
    <Volume2 v-else aria-hidden="true" />
  </button>
</template>
