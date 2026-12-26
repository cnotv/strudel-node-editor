<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Disc3,
  Footprints,
  ChartNoAxesGantt,
  Volume1,
  Volume2,
  VolumeX,
  AlignCenterVertical,
  Lock,
  ScanEye,
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Timer
} from 'lucide-vue-next'
import { StrudelFlowMuteSolo } from '@webgamekit/strudel-flow'
import IconButton from '../../components/IconButton.vue'
import { Slider } from '../../components/ui/slider'
import { Select } from '../../components/ui/select'
import { Toggle } from '../../components/ui/toggle'
import {
  STRUDEL_TIMELINE_CENTRED_ANCHOR,
  STRUDEL_TIMELINE_DEFAULT_VOLUME,
  STRUDEL_TIMELINE_FOLLOW_MARGIN,
  STRUDEL_TIMELINE_LOW_VOLUME,
  STRUDEL_TIMELINE_MIN_CYCLE_WIDTH,
  STRUDEL_TIMELINE_PROGRESSION_OPTIONS,
  STRUDEL_TIMELINE_SEEK_STEP
} from '../config'
import type { StrudelSourceRange, StrudelTimelineLane, StrudelTimelineProgression } from '../types'
import { useTouchSeek } from './useTouchSeek'

const props = defineProps<{
  playheadCycle: number
  timelineBars: number
  /** Each instrument's notes over the song, drawn above the playhead when the lanes are on. */
  lanes?: StrudelTimelineLane[]
  /** False until a pattern has been read, so the lanes have nothing to draw yet. */
  lanesMeasured: boolean
  /** How loud the live output is, from 0 to 1. */
  volume: number
  cyclesPerSecond: number
  /** Beats in one cycle, so the readout can say which step the playhead is on. */
  stepsPerCycle: number
  loopEnabled: boolean
  isPlaying: boolean
  /** True while the queue holds enough songs to step between. */
  canSkip?: boolean
  /** True while the sounds load after Play, so the button shows progress instead of a dead click. */
  isLoading?: boolean
}>()

const emit = defineEmits<{
  seek: [cycle: number]
  play: []
  pause: []
  stop: []
  skip: [step: -1 | 1]
  'update:loopEnabled': [enabled: boolean]
  'update:volume': [volume: number]
  selectNote: [ranges: StrudelSourceRange[], laneName: string]
  selectLane: [ranges: StrudelSourceRange[], laneName: string]
  muteLane: [nodeId: string]
  soloLane: [nodeId: string]
}>()

const trackElement = ref<HTMLElement | null>(null)
const showLanes = ref(false)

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
const progression = ref<StrudelTimelineProgression>('centered')

// Only a read pattern has lanes, so turning them on before that starts the read.
watch(showLanes, (shown) => {
  if (shown && !props.lanesMeasured && !props.isPlaying && !props.isLoading) {
    emit('play')
  }
})
// Without the lanes there is no cursor to centre on, so the timeline always starts at the left.
const layoutProgression = computed(() =>
  progression.value === 'centered' && !showLanes.value ? 'follow' : progression.value
)
const progressionIcons = { static: Lock, follow: ScanEye, centered: AlignCenterVertical }
const progressionOptions = STRUDEL_TIMELINE_PROGRESSION_OPTIONS.map((option) => ({
  ...option,
  icon: progressionIcons[option.value]
}))
const onProgressionPicked = (value: string): void => {
  const picked = STRUDEL_TIMELINE_PROGRESSION_OPTIONS.find((option) => option.value === value)
  if (picked !== undefined) {
    progression.value = picked.value
  }
}
const scrollerElement = ref<HTMLElement | null>(null)
const hiddenBefore = ref(false)
const hiddenAfter = ref(false)
const scrollerWidth = ref(0)
let resizeObserver: ResizeObserver | null = null

// The fades at either end are the clue that the song goes on past the edge.
const readHiddenEnds = (): void => {
  const scroller = scrollerElement.value
  if (scroller === null) {
    return
  }
  // The scroller's own width cannot be read back: its padding is a share of that width, so it
  // never shrinks beside the lane names. The room it has is the body less those names.
  const namesWidth = scroller.previousElementSibling?.getBoundingClientRect().width ?? 0
  scrollerWidth.value = (scroller.parentElement?.clientWidth ?? scroller.clientWidth) - namesWidth
  hiddenBefore.value = scroller.scrollLeft > 0
  hiddenAfter.value = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1
}

onMounted(() => {
  const scroller = scrollerElement.value
  if (scroller === null || typeof ResizeObserver === 'undefined') {
    return
  }
  resizeObserver = new ResizeObserver(readHiddenEnds)
  resizeObserver.observe(scroller)
  if (scroller.parentElement !== null) {
    resizeObserver.observe(scroller.parentElement)
  }
  readHiddenEnds()
  void nextTick(moveTimelineWithPlayhead)
})

onBeforeUnmount(() => resizeObserver?.disconnect())

watch(() => [props.timelineBars, showLanes.value, props.lanes?.length], readHiddenEnds, {
  flush: 'post'
})

// How far the track starts from the scroller's left edge once scrolled to the start: the
// padding, which in centred mode is half the width.
const readTrackInset = (scroller: HTMLElement, track: HTMLElement): number =>
  track.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft

// Where the playhead sits inside the scrolling content, in pixels.
const readPlayheadOffset = (scroller: HTMLElement, track: HTMLElement): number =>
  readTrackInset(scroller, track) + (props.playheadCycle / props.timelineBars) * track.offsetWidth

// The scroll position the centred mode last set, so its own scroll event is not taken for a drag.
let lastCentredScroll = -1

const scrollToKeepPlayheadInView = (scroller: HTMLElement, playheadOffset: number): void => {
  const margin = STRUDEL_TIMELINE_FOLLOW_MARGIN
  const visible =
    playheadOffset >= scroller.scrollLeft + margin &&
    playheadOffset <= scroller.scrollLeft + scroller.clientWidth - margin
  if (!visible) {
    scroller.scrollLeft = playheadOffset - scroller.clientWidth / 2
  }
}

const moveTimelineWithPlayhead = (): void => {
  const scroller = scrollerElement.value
  const track = trackElement.value
  if (scroller === null || track === null || layoutProgression.value === 'static') {
    return
  }
  const playheadOffset = readPlayheadOffset(scroller, track)
  if (layoutProgression.value === 'follow') {
    scrollToKeepPlayheadInView(scroller, playheadOffset)
    return
  }
  scroller.scrollLeft = playheadOffset - scroller.clientWidth * STRUDEL_TIMELINE_CENTRED_ANCHOR
  lastCentredScroll = scroller.scrollLeft
}

// Dragging the timeline under the fixed cursor moves the playhead to whatever is centred.
const seekFromCentredScroll = (): void => {
  const scroller = scrollerElement.value
  const track = trackElement.value
  if (
    layoutProgression.value !== 'centered' ||
    scroller === null ||
    track === null ||
    Math.abs(scroller.scrollLeft - lastCentredScroll) < 1
  ) {
    return
  }
  lastCentredScroll = scroller.scrollLeft
  const centredOffset =
    scroller.scrollLeft +
    scroller.clientWidth * STRUDEL_TIMELINE_CENTRED_ANCHOR -
    readTrackInset(scroller, track)
  emit('seek', Math.min(Math.max(centredOffset / track.offsetWidth, 0), 1) * props.timelineBars)
}

// The names are moved by the same distance as the lanes rather than scrolled to it, so the two
// stay level however far each could scroll on its own.
const laneScrollTop = ref(0)

// The names clip, so the wheel over them scrolls the lanes they sit beside.
const scrollLanesFromNames = (event: WheelEvent): void => {
  if (scrollerElement.value !== null) {
    scrollerElement.value.scrollTop += event.deltaY
  }
}

const onScrolled = (): void => {
  laneScrollTop.value = scrollerElement.value?.scrollTop ?? 0
  readHiddenEnds()
  seekFromCentredScroll()
}

watch(() => [props.playheadCycle, layoutProgression.value], moveTimelineWithPlayhead, {
  flush: 'post'
})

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

const onSliderMoved = (values: number[] | undefined): void => {
  const [cycle] = values ?? []
  if (cycle !== undefined) {
    emit('seek', cycle)
  }
}

const touchSeek = useTouchSeek(
  trackElement,
  () => props.timelineBars,
  (cycle) => emit('seek', cycle)
)

// The padding that lets the first and last cycle reach the anchor. Percentages would resolve
// against the body, lane names included, so it is worked out from the scroller itself.
const scrollerStyle = computed(() =>
  layoutProgression.value === 'centered'
    ? {
        paddingInline: `${scrollerWidth.value * STRUDEL_TIMELINE_CENTRED_ANCHOR}px ${
          scrollerWidth.value * (1 - STRUDEL_TIMELINE_CENTRED_ANCHOR)
        }px`
      }
    : undefined
)

// Centred mode pads the scroller by half its width on each side, so 100% of what is left is nothing.
const trackStyle = computed(() => ({
  width:
    layoutProgression.value === 'centered'
      ? `${props.timelineBars * STRUDEL_TIMELINE_MIN_CYCLE_WIDTH}px`
      : `max(100%, ${props.timelineBars * STRUDEL_TIMELINE_MIN_CYCLE_WIDTH}px)`,
  '--timeline-cycles': props.timelineBars,
  '--timeline-steps-per-cycle': props.stepsPerCycle,
  '--slider-playhead-line-opacity': showLanes.value ? 0 : 1,
  '--slider-playhead-extent': `calc(${showLanes.value ? (props.lanes?.length ?? 0) : 0} * (var(--spacing-3) + 1px))`
}))

const cycleReadout = computed(() => `${Math.floor(props.playheadCycle) + 1}/${props.timelineBars}`)
const stepReadout = computed(() => {
  const fractionOfCycle = props.playheadCycle - Math.floor(props.playheadCycle)
  return `${Math.floor(fractionOfCycle * props.stepsPerCycle) + 1}/${props.stepsPerCycle}`
})
const timeReadout = computed(() => `${(props.playheadCycle / props.cyclesPerSecond).toFixed(1)}s`)
</script>

<template>
  <section class="strudel-timeline" aria-label="Timeline">
    <div class="strudel-timeline__controls">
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
        <LoaderCircle v-if="isLoading" class="strudel-timeline__spinner" aria-hidden="true" />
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
      <div class="strudel-timeline__sound">
        <div class="strudel-timeline__volume">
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
      <Toggle
        v-model="showLanes"
        size="sm"
        title="Show instrument cycles"
        aria-label="Show instrument cycles"
      >
        <ChartNoAxesGantt aria-hidden="true" />
      </Toggle>
      <Select
        :model-value="progression"
        :options="progressionOptions"
        class="strudel-timeline__progression"
        aria-label="Timeline progression"
        @update:model-value="onProgressionPicked"
      >
        <template #icon>
          <component :is="progressionIcons[progression]" aria-hidden="true" />
        </template>
      </Select>
      <p class="strudel-timeline__readout">
        <span class="strudel-timeline__reading">
          <span title="Cycle" role="img" aria-label="Cycle"><Disc3 aria-hidden="true" /></span>
          {{ cycleReadout }}
        </span>
        <span class="strudel-timeline__reading">
          <span title="Step" role="img" aria-label="Step"><Footprints aria-hidden="true" /></span>
          {{ stepReadout }}
        </span>
        <span class="strudel-timeline__reading">
          <span title="Time" role="img" aria-label="Time"><Timer aria-hidden="true" /></span>
          {{ timeReadout }}
        </span>
      </p>
    </div>
    <div class="strudel-timeline__body">
      <div
        v-if="showLanes && lanes?.length"
        class="strudel-timeline__lane-names"
        @wheel.prevent="scrollLanesFromNames"
      >
        <div
          class="strudel-timeline__lane-names-track"
          :style="{ transform: `translateY(${-laneScrollTop}px)` }"
        >
          <div v-for="lane in lanes" :key="lane.name" class="strudel-timeline__lane-row">
            <button
              type="button"
              class="strudel-timeline__lane-name"
              :title="`Select the code of ${lane.name}`"
              :disabled="lane.sourceRanges.length === 0"
              @click="emit('selectLane', lane.sourceRanges, lane.sound)"
            >
              {{ lane.name }}
            </button>
            <StrudelFlowMuteSolo
              v-if="lane.nodeId !== undefined"
              :title="lane.name"
              :is-muted="lane.isMuted === true"
              :is-soloed="lane.isSoloed === true"
              can-mute
              can-solo
              button-class="strudel-timeline__lane-action"
              @mute="emit('muteLane', lane.nodeId)"
              @solo="emit('soloLane', lane.nodeId)"
            />
          </div>
        </div>
      </div>
      <div
        ref="scrollerElement"
        class="strudel-timeline__scroller"
        :class="{
          'strudel-timeline__scroller--hidden-before':
            hiddenBefore && layoutProgression !== 'centered',
          'strudel-timeline__scroller--hidden-after':
            hiddenAfter && layoutProgression !== 'centered'
        }"
        :style="scrollerStyle"
        @scroll.passive="onScrolled"
      >
        <!-- The track hosts the cycle and step marks: scoped styles never reach the slider's
           radix root, so the marks cannot live on the slider itself. -->
        <div
          ref="trackElement"
          class="strudel-timeline__track"
          :class="{ 'strudel-timeline__track--ruler': showLanes }"
          :style="trackStyle"
          @pointerdown.capture="touchSeek.onPointerDown"
          @pointermove.capture="touchSeek.onPointerMove"
          @pointerup.capture="touchSeek.onPointerUp"
          @pointercancel.capture="touchSeek.onPointerCancel"
        >
          <div
            class="strudel-timeline__header"
            :class="{ 'strudel-timeline__header--pinned': showLanes }"
          >
            <ol v-if="showLanes" class="strudel-timeline__ruler" aria-hidden="true">
              <li
                v-for="cycleNumber in timelineBars"
                :key="cycleNumber"
                :style="{ left: `${((cycleNumber - 1) / timelineBars) * 100}%` }"
              >
                {{ cycleNumber }}
              </li>
            </ol>
            <Slider
              :model-value="[playheadCycle]"
              :min="0"
              :max="timelineBars"
              :step="STRUDEL_TIMELINE_SEEK_STEP"
              label="Playhead"
              orientation="horizontal"
              variant="playhead"
              @update:model-value="onSliderMoved"
            />
          </div>
          <p v-if="showLanes && isLoading" class="strudel-timeline__lanes-loading" role="status">
            <LoaderCircle class="strudel-timeline__spinner" aria-hidden="true" />
            Reading the pattern
          </p>
          <div v-if="showLanes" class="strudel-timeline__lanes">
            <div
              v-for="lane in lanes"
              :key="lane.name"
              class="strudel-timeline__lane"
              :class="{ 'strudel-timeline__lane--muted': lane.isMuted === true }"
            >
              <button
                v-for="(note, noteIndex) in lane.notes"
                :key="noteIndex"
                type="button"
                class="strudel-timeline__note"
                :aria-label="`${lane.name} at cycle ${note.beginCycle}`"
                :disabled="note.sourceRanges.length === 0"
                :style="{
                  left: `${(note.beginCycle / timelineBars) * 100}%`,
                  width: `${(note.durationCycles / timelineBars) * 100}%`
                }"
                @click="emit('selectNote', note.sourceRanges, lane.sound)"
              ></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.strudel-timeline {
  display: grid;
  gap: var(--spacing-2);
  color: var(--color-muted-foreground);
}

.strudel-timeline__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
}

.strudel-timeline__spinner {
  animation: strudel-timeline-spin 1s linear infinite;
}

@keyframes strudel-timeline-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .strudel-timeline__spinner {
    animation-duration: 3s;
  }
}

.strudel-timeline__readout {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-3);
  margin: 0 0 0 auto;
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.strudel-timeline__reading {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
}

.strudel-timeline__reading svg {
  width: 1rem;
  height: 1rem;
}

.strudel-timeline__scroller {
  /* Room for half of the first cycle number, which is centred on the start of the line. */
  padding-inline: var(--spacing-2);
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  touch-action: pan-x;
  padding-block: var(--spacing-1);
  scrollbar-width: thin;
  scrollbar-color: var(--color-border) transparent;
}

.strudel-timeline__scroller--hidden-before {
  mask-image: linear-gradient(to right, transparent, black var(--spacing-8));
}

.strudel-timeline__scroller--hidden-after {
  mask-image: linear-gradient(to left, transparent, black var(--spacing-8));
}

.strudel-timeline__scroller--hidden-before.strudel-timeline__scroller--hidden-after {
  mask-image: linear-gradient(
    to right,
    transparent,
    black var(--spacing-8),
    black calc(100% - var(--spacing-8)),
    transparent
  );
}

/* A new stacking context, so the marks drawn at z-index -1 sit under the slider's line and
   playhead but above whatever is behind the timeline. */
.strudel-timeline__track {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: var(--spacing-5);
}

/* The panel grows out of the button, sharing its background, as a player's volume does. */
.strudel-timeline__sound {
  position: relative;
  border-radius: var(--radius-md);
}

.strudel-timeline__sound:hover,
.strudel-timeline__sound:focus-within {
  background: var(--panel-item-bg-hover);
}

.strudel-timeline__volume {
  position: absolute;
  bottom: 100%;
  left: 0;
  z-index: 100;
  display: none;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding-block: var(--spacing-2);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  background: var(--panel-item-bg-hover);
}

.strudel-timeline__sound:hover .strudel-timeline__volume,
.strudel-timeline__sound:focus-within .strudel-timeline__volume {
  display: flex;
}

.strudel-timeline__ruler {
  width: 100%;
  height: var(--spacing-3);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-xs);
  font-variant-numeric: tabular-nums;
  line-height: var(--spacing-3);
  pointer-events: none;
  user-select: none;
}

.strudel-timeline__ruler li {
  position: absolute;
  transform: translateX(-50%);
}

/* The numbers and the playhead line stay together at the top while the lanes scroll under them. */
.strudel-timeline__header--pinned {
  position: sticky;
  top: calc(-1 * var(--spacing-1));
  z-index: 2;
  background: var(--color-background);
}

/* The cycle and step marks live on the pinned header, under the numbers, so they stay with it. */
.strudel-timeline__header--pinned::before {
  content: '';
  position: absolute;
  inset: var(--spacing-3) 0 0;
  pointer-events: none;
  background-image:
    repeating-linear-gradient(
      to right,
      var(--color-muted-foreground) 0 1px,
      transparent 1px calc(100% / var(--timeline-cycles))
    ),
    repeating-linear-gradient(
      to right,
      var(--color-border) 0 1px,
      transparent 1px calc(100% / (var(--timeline-cycles) * var(--timeline-steps-per-cycle)))
    );
  background-size:
    100% 100%,
    100% 50%;
  background-position:
    0 0,
    0 50%;
  background-repeat: no-repeat;
}

.strudel-timeline__track--ruler::before {
  display: none;
}

.strudel-timeline__lanes-loading {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
  margin: 0;
  padding: var(--spacing-1) 0;
  font-size: var(--font-size-xs);
}

.strudel-timeline__lanes-loading svg {
  width: var(--font-size-base);
  height: var(--font-size-base);
}

.strudel-timeline__lanes {
  display: grid;
  width: 100%;
}

/* Past 15 lanes the body scrolls, so a long song never pushes the editor off the page. */
.strudel-timeline__body {
  --timeline-visible-lanes: 15;
  --timeline-lane-height: calc(var(--spacing-3) + 1px);
  --timeline-chrome: calc(2 * var(--spacing-1) + 2 * var(--spacing-3) + var(--spacing-5));

  display: flex;
  min-width: 0;
  max-height: calc(
    var(--timeline-chrome) + var(--timeline-visible-lanes) * var(--timeline-lane-height)
  );
}

/* The scroller is the one that scrolls down, so the ruler can stay stuck to its top. */
.strudel-timeline__scroller {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
}

/* The names sit level with their lanes: the same top padding, ruler and slider rows above them,
   and they slide up under the ruler's row, not beside it. */
.strudel-timeline__lane-names {
  overflow: hidden;
  clip-path: inset(var(--spacing-3) 0 0);
  max-width: 8rem;
  padding-inline-end: var(--spacing-2);
  flex-shrink: 0;
}

.strudel-timeline__lane-names-track {
  display: grid;
  align-content: start;
  grid-template-columns: minmax(0, 1fr);
  padding-block: calc(var(--spacing-1) + var(--spacing-3) + var(--spacing-5)) var(--spacing-1);
}

.strudel-timeline__lane-row {
  display: flex;
  min-width: 0;
  align-items: center;
  height: calc(var(--spacing-3) + 1px);
}

.strudel-timeline__lane-name {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  height: calc(var(--spacing-3) + 1px);
  padding: 0 var(--spacing-2) 1px 0;
  overflow: hidden;
  border: 0;
  background: none;
  color: inherit;
  font-size: var(--font-size-xs);
  line-height: var(--spacing-3);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.strudel-timeline__lane-name:hover:not(:disabled) {
  color: var(--color-foreground);
}

.strudel-timeline__lane {
  position: relative;
  box-sizing: content-box;
  height: var(--spacing-3);
  border-bottom: 1px solid var(--color-border);

  /* The cycle lines of the ruler carry on through the lanes, so a note reads against its number. */
  background:
    repeating-linear-gradient(
      to right,
      var(--color-border) 0 1px,
      transparent 1px calc(100% / var(--timeline-cycles))
    ),
    var(--color-muted);
}

.strudel-timeline__lane--muted {
  opacity: 0.4;
}

.strudel-timeline__note {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 2px;
  padding: 0;
  border: 0;
  border-right: 1px solid transparent;
  border-radius: 1px;

  /* The transparent edge leaves a gap, so notes that touch still read as separate hits. */
  background: var(--color-primary);
  background-clip: padding-box;
  cursor: pointer;
}

.strudel-timeline__note:disabled {
  cursor: default;
}

:global(.select__trigger.strudel-timeline__progression) {
  width: auto;
  height: var(--btn-sm-height);
  gap: var(--spacing-1);
  padding: 0 var(--spacing-1);
  border-color: transparent;
  background: transparent;
  font-size: var(--font-size-xs);
}

:global(.select__trigger.strudel-timeline__progression:hover) {
  background: var(--color-accent);
}

:global(.select__trigger.strudel-timeline__progression svg) {
  width: var(--font-size-base);
  height: var(--font-size-base);
}

:global(.select__trigger.strudel-timeline__progression svg:last-child) {
  width: var(--font-size-xs);
  height: var(--font-size-xs);
}

/* A taller line on every cycle and a short tick on every step, from custom properties set on
   this same element. */
.strudel-timeline__track::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0 0 auto;
  height: var(--spacing-5);
  pointer-events: none;
  background-image:
    repeating-linear-gradient(
      to right,
      var(--color-muted-foreground) 0 1px,
      transparent 1px calc(100% / var(--timeline-cycles))
    ),
    repeating-linear-gradient(
      to right,
      var(--color-border) 0 1px,
      transparent 1px calc(100% / (var(--timeline-cycles) * var(--timeline-steps-per-cycle)))
    );
  background-size:
    100% 100%,
    100% 50%;
  background-position:
    0 0,
    0 50%;
  background-repeat: no-repeat;
}

/* With the lanes on, the ruler is only the numbers and the cycle lines: no step ticks and no
   line under them, so the bars of the lanes start right below. The slider stays, invisible,
   as the thing that takes the drag, with the playhead on it (see `--slider-playhead-line-opacity`). */
.strudel-timeline__track.strudel-timeline__track--ruler::before {
  background-image: repeating-linear-gradient(
    to right,
    var(--color-muted-foreground) 0 1px,
    transparent 1px calc(100% / var(--timeline-cycles))
  );
  background-size: 100% 100%;
  background-position: 0 0;
}
</style>

<!-- The shared buttons render inside the flow package's component, out of reach of scoped styles. -->
<style>
.strudel-timeline__lane-row .strudel-timeline__lane-action {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--spacing-3);
  height: var(--spacing-3);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}

.strudel-timeline__lane-row .strudel-timeline__lane-action:hover,
.strudel-timeline__lane-row .strudel-timeline__lane-action[aria-pressed='true'] {
  color: var(--color-foreground);
}

.strudel-timeline__lane-row .strudel-timeline__lane-action svg {
  width: 100%;
  height: 100%;
}
</style>
