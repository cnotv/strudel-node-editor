<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume1,
  Volume2,
  VolumeX
} from 'lucide-vue-next'
import IconButton from './IconButton.vue'
import { Slider } from './ui/slider'
import { Toggle } from './ui/toggle'
import { STRUDEL_TIMELINE_DEFAULT_VOLUME, STRUDEL_TIMELINE_LOW_VOLUME } from '../editor/config'

const props = defineProps<{
  /** How loud the live output is, from 0 to 1. */
  volume: number
  loopEnabled: boolean
  isPlaying: boolean
  /** True while the queue holds enough songs to step between. */
  canSkip?: boolean
  /** True while the sounds load after Play, so the button shows progress instead of a dead click. */
  isLoading?: boolean
}>()

const emit = defineEmits<{
  play: []
  pause: []
  stop: []
  skip: [step: -1 | 1]
  'update:loopEnabled': [enabled: boolean]
  'update:volume': [volume: number]
}>()

// What the mute button brings back, since muting sets the volume itself to zero.
const lastAudibleVolume = ref(STRUDEL_TIMELINE_DEFAULT_VOLUME)
const isMuted = computed(() => props.volume === 0)
const volumeIcon = computed(() => {
  if (isMuted.value) {
    return VolumeX
  }
  return props.volume < STRUDEL_TIMELINE_LOW_VOLUME ? Volume1 : Volume2
})
const volumeLabel = computed(() => (isMuted.value ? 'Sound off' : 'Sound on'))

const onVolumeMoved = (values: number[] | undefined): void => {
  const [level] = values ?? []
  if (level === undefined) {
    return
  }
  if (level > 0) {
    lastAudibleVolume.value = level
  }
  emit('update:volume', level)
}

const onMutePressed = (): void => {
  emit('update:volume', isMuted.value ? lastAudibleVolume.value : 0)
}

const playPauseLabel = computed(() => {
  if (props.isLoading) {
    return 'Loading sounds'
  }
  return props.isPlaying ? 'Pause' : 'Play from here'
})
const loopLabel = computed(() => (props.loopEnabled ? 'Loop on' : 'Loop off'))

const onPlayPausePressed = (): void => {
  if (props.isPlaying) {
    emit('pause')
    return
  }
  emit('play')
}
</script>

<template>
  <div class="transport" role="group" aria-label="Transport">
    <IconButton
      v-if="canSkip"
      size="sm"
      variant="ghost"
      title="Previous song"
      aria-label="Previous song"
      :disabled="isLoading"
      @click="emit('skip', -1)"
    >
      <SkipBack aria-hidden="true" />
    </IconButton>
    <IconButton
      size="sm"
      variant="ghost"
      :title="playPauseLabel"
      :aria-label="playPauseLabel"
      :disabled="isLoading"
      :aria-busy="isLoading ? 'true' : undefined"
      @click="onPlayPausePressed"
    >
      <LoaderCircle v-if="isLoading" class="transport__spinner" aria-hidden="true" />
      <Pause v-else-if="isPlaying" aria-hidden="true" />
      <Play v-else aria-hidden="true" />
    </IconButton>
    <IconButton
      v-if="canSkip"
      size="sm"
      variant="ghost"
      title="Next song"
      aria-label="Next song"
      :disabled="isLoading"
      @click="emit('skip', 1)"
    >
      <SkipForward aria-hidden="true" />
    </IconButton>
    <IconButton
      size="sm"
      variant="ghost"
      title="Stop and rewind"
      aria-label="Stop and rewind"
      @click="emit('stop')"
    >
      <Square aria-hidden="true" />
    </IconButton>
    <Toggle
      size="sm"
      :model-value="loopEnabled"
      :title="loopLabel"
      :aria-label="loopLabel"
      @update:model-value="emit('update:loopEnabled', $event)"
    >
      <Repeat aria-hidden="true" />
    </Toggle>
    <div class="transport__sound">
      <div class="transport__volume">
        <Slider
          :model-value="[volume]"
          :min="0"
          :max="1"
          :step="0.05"
          label="Volume"
          orientation="vertical"
          variant="volume"
          @update:model-value="onVolumeMoved"
        />
      </div>
      <IconButton
        size="sm"
        variant="ghost"
        :title="volumeLabel"
        :aria-label="volumeLabel"
        @click="onMutePressed"
      >
        <component :is="volumeIcon" aria-hidden="true" />
      </IconButton>
    </div>
  </div>
</template>

<style scoped>
.transport {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
}

.transport__spinner {
  animation: transport-spin 1s linear infinite;
}

@keyframes transport-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .transport__spinner {
    animation-duration: 3s;
  }
}

/* The panel grows out of the button, sharing its background, as a player's volume does. */
.transport__sound {
  position: relative;
  border-radius: var(--radius-md);
}

.transport__sound:hover,
.transport__sound:focus-within {
  background: var(--panel-item-bg-hover);
}

.transport__volume {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 100;
  display: none;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding-block: var(--spacing-2);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  background: var(--panel-item-bg-hover);
}

.transport__sound:hover .transport__volume,
.transport__sound:focus-within .transport__volume {
  display: flex;
}
</style>
