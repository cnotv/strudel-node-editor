<script setup lang="ts">
import { computed, ref } from 'vue'
import { Ellipsis, LoaderCircle, Pause, Play, SkipBack, SkipForward, Square } from 'lucide-vue-next'
import IconButton from './IconButton.vue'
import { Slider } from './ui/slider'
import { Toggle } from './ui/toggle'
import { STRUDEL_TIMELINE_DEFAULT_VOLUME } from '../editor/config'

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
const isMoreOpen = ref(false)
const moreLabel = computed(() => (isMoreOpen.value ? 'Hide more controls' : 'More controls'))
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
      size="md"
      variant="ghost"
      class="transport__button"
      title="Previous song"
      aria-label="Previous song"
      :disabled="isLoading"
      @click="emit('skip', -1)"
    >
      <SkipBack fill="currentColor" aria-hidden="true" />
    </IconButton>
    <IconButton
      size="md"
      variant="ghost"
      class="transport__button transport__button--play"
      :title="playPauseLabel"
      :aria-label="playPauseLabel"
      :disabled="isLoading"
      :aria-busy="isLoading ? 'true' : undefined"
      @click="onPlayPausePressed"
    >
      <LoaderCircle v-if="isLoading" class="transport__spinner" aria-hidden="true" />
      <Pause v-else-if="isPlaying" fill="currentColor" aria-hidden="true" />
      <Play v-else fill="currentColor" aria-hidden="true" />
    </IconButton>
    <IconButton
      v-if="canSkip"
      size="md"
      variant="ghost"
      class="transport__button"
      title="Next song"
      aria-label="Next song"
      :disabled="isLoading"
      @click="emit('skip', 1)"
    >
      <SkipForward fill="currentColor" aria-hidden="true" />
    </IconButton>
    <IconButton
      size="md"
      variant="ghost"
      class="transport__button"
      title="Stop and rewind"
      aria-label="Stop and rewind"
      @click="emit('stop')"
    >
      <Square fill="currentColor" aria-hidden="true" />
    </IconButton>
    <slot />
    <IconButton
      size="md"
      variant="ghost"
      class="transport__button transport__more"
      :title="moreLabel"
      :aria-label="moreLabel"
      :aria-expanded="isMoreOpen"
      aria-controls="transport-extras"
      @click="isMoreOpen = !isMoreOpen"
    >
      <Ellipsis aria-hidden="true" />
    </IconButton>
    <div id="transport-extras" class="transport__extras" :data-open="isMoreOpen">
      <Toggle
        class="transport__loop"
        :model-value="loopEnabled"
        :title="loopLabel"
        :aria-label="loopLabel"
        @update:model-value="emit('update:loopEnabled', $event)"
      >
        Loop
      </Toggle>
      <div class="transport__volume" role="group" aria-label="Volume">
        <button
          type="button"
          class="transport__mute"
          :title="volumeLabel"
          :aria-label="volumeLabel"
          @click="onMutePressed"
        >
          Vol
        </button>
        <Slider
          class="transport__slider"
          :model-value="[volume]"
          :min="0"
          :max="1"
          :step="0.05"
          label="Volume"
          @update:model-value="onVolumeMoved"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.transport {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

/* Round, filled and the same size, so the icons sit on the centre of each button. */
.transport .transport__button.btn--icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--btn-md-height);
  height: var(--btn-md-height);
  padding: 0;
  border-radius: var(--radius-full);
  background: var(--color-muted);
  color: var(--color-foreground);
}

.transport .transport__button.btn--icon:hover {
  background: var(--panel-item-bg-selected);
}

.transport .transport__button.btn--icon svg {
  width: var(--font-size-base);
  height: var(--font-size-base);
}

.transport .transport__button--play.btn--icon {
  background: var(--color-playhead);
  color: var(--color-primary-foreground);
}

.transport .transport__button--play.btn--icon:hover {
  background: var(--color-playhead);
  filter: brightness(1.08);
}

.transport__extras {
  display: contents;
}

.transport .transport__more.btn--icon {
  display: none;
}

.transport__loop {
  gap: var(--spacing-1);
  width: auto;
  height: var(--btn-md-height);
  padding-inline: var(--spacing-3);
  border-radius: var(--radius-full);
  background: var(--color-muted);
  font-size: var(--font-size-sm);
}

.transport__volume {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  width: 8rem;
  color: var(--color-muted-foreground);
}

.transport__mute {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}

.transport__mute {
  font-size: var(--font-size-sm);
}

.transport__mute[aria-label='Sound off'] {
  opacity: var(--opacity-muted);
}

:global(.transport__slider .slider__range) {
  background: var(--color-playhead);
}

/* A phone keeps play, stop and the tempo in the bar; Loop and volume open from More. */
@media (width <= 600px) {
  .transport .transport__more.btn--icon {
    display: inline-flex;
  }

  .transport__extras {
    display: none;
  }

  .transport__extras[data-open='true'] {
    position: absolute;
    inset-block-start: calc(100% + var(--spacing-2));
    inset-inline-start: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--spacing-3);
    min-width: 14rem;
    padding: var(--spacing-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-background);
    box-shadow: var(--shadow-lg);
  }

  .transport__extras[data-open='true'] .transport__volume {
    width: auto;
  }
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
</style>
