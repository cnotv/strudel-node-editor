<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Disc3,
  Flag,
  ZoomIn,
  ZoomOut,
  MoveVertical,
  Footprints,
  ChartNoAxesGantt,
  AlignCenterVertical,
  Lock,
  ScanEye,
  LoaderCircle,
  Repeat2,
  Timer,
  X
} from 'lucide-vue-next'
import { StrudelFlowMuteSolo } from '@webgamekit/strudel-flow'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Slider } from '../../components/ui/slider'
import { Select } from '../../components/ui/select'
import { Toggle } from '../../components/ui/toggle'
import {
  STRUDEL_TIMELINE_CENTRED_ANCHOR,
  STRUDEL_TIMELINE_FOLLOW_MARGIN,
  STRUDEL_TIMELINE_LANE_HEIGHT_STEPS,
  STRUDEL_TIMELINE_LANE_HEIGHT_STORAGE_KEY,
  STRUDEL_TIMELINE_MIN_CYCLE_WIDTH,
  STRUDEL_TIMELINE_ZOOM_STEPS,
  STRUDEL_TIMELINE_ZOOM_STORAGE_KEY,
  STRUDEL_TIMELINE_PROGRESSION_OPTIONS,
  STRUDEL_TIMELINE_SEEK_STEP
} from '../config'
import type {
  StrudelLoopRegion,
  StrudelSectionMarker,
  StrudelSourceRange,
  StrudelTimelineLane,
  StrudelTimelineProgression
} from '../types'
import { describeLoopRegion, loopRegionFromDrag } from './loopRegion'
import { markersWithin } from './sectionMarkers'
import { readStoredStep, stepAlong } from './timelineZoom'
import { readStorage, writeStorage } from '../../utils/storage'
import { STRUDEL_SECTION_NAME_MAX_LENGTH } from '../config'
import { useTouchSeek } from './useTouchSeek'

const props = defineProps<{
  playheadCycle: number
  timelineBars: number
  /** Each instrument's notes over the song, drawn above the playhead when the lanes are on. */
  lanes?: StrudelTimelineLane[]
  /** False until a pattern has been read, so the lanes have nothing to draw yet. */
  lanesMeasured: boolean
  cyclesPerSecond: number
  /** Beats in one cycle, so the readout can say which step the playhead is on. */
  stepsPerCycle: number
  isPlaying: boolean
  /** The stretch that loops by itself, or null when the whole song loops. */
  loopRegion?: StrudelLoopRegion | null
  /** The sections the player named on this song, in bar order. */
  sectionMarkers?: StrudelSectionMarker[]
  /** True while the sounds load after Play, so the button shows progress instead of a dead click. */
  isLoading?: boolean
}>()

const emit = defineEmits<{
  seek: [cycle: number]
  setLoopRegion: [region: StrudelLoopRegion | null]
  addSection: [bar: number, name: string]
  removeSection: [bar: number]
  play: []
  selectNote: [ranges: StrudelSourceRange[], laneName: string]
  selectLane: [ranges: StrudelSourceRange[], laneName: string]
  muteLane: [nodeId: string]
  soloLane: [nodeId: string]
}>()

const trackElement = ref<HTMLElement | null>(null)
const showLanes = ref(false)

const zoom = ref(
  readStoredStep(STRUDEL_TIMELINE_ZOOM_STEPS, readStorage(STRUDEL_TIMELINE_ZOOM_STORAGE_KEY), 1)
)
const laneHeightScale = ref(
  readStoredStep(
    STRUDEL_TIMELINE_LANE_HEIGHT_STEPS,
    readStorage(STRUDEL_TIMELINE_LANE_HEIGHT_STORAGE_KEY),
    1
  )
)
const cycleWidth = computed(() => STRUDEL_TIMELINE_MIN_CYCLE_WIDTH * zoom.value)
const canZoomOut = computed(() => zoom.value > STRUDEL_TIMELINE_ZOOM_STEPS[0])
const canZoomIn = computed(
  () => zoom.value < STRUDEL_TIMELINE_ZOOM_STEPS[STRUDEL_TIMELINE_ZOOM_STEPS.length - 1]
)

const changeZoom = (direction: 1 | -1): void => {
  zoom.value = stepAlong(STRUDEL_TIMELINE_ZOOM_STEPS, zoom.value, direction)
  writeStorage(STRUDEL_TIMELINE_ZOOM_STORAGE_KEY, String(zoom.value))
}

// One button cycles the heights, so a phone toolbar needs no second control for it.
const cycleLaneHeight = (): void => {
  const steps = STRUDEL_TIMELINE_LANE_HEIGHT_STEPS
  laneHeightScale.value = steps[(steps.indexOf(laneHeightScale.value) + 1) % steps.length]
  writeStorage(STRUDEL_TIMELINE_LANE_HEIGHT_STORAGE_KEY, String(laneHeightScale.value))
}

watch([zoom, laneHeightScale], () => nextTick(readHiddenEnds))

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

const onSliderMoved = (values: number[] | undefined): void => {
  const [cycle] = values ?? []
  if (cycle !== undefined) {
    emit('seek', cycle)
  }
}

// Dragging picks the loop while this is on, over the whole track, so it cannot also seek.
const isPickingLoop = ref(false)
const draftLoopRegion = ref<StrudelLoopRegion | null>(null)
let loopDragStartFraction = 0

const readTrackFraction = (event: PointerEvent): number => {
  const track = trackElement.value
  const bounds = track?.getBoundingClientRect()
  return bounds === undefined || bounds.width === 0
    ? 0
    : (event.clientX - bounds.left) / bounds.width
}

const onLoopPointerDown = (event: PointerEvent): void => {
  loopDragStartFraction = readTrackFraction(event)
  draftLoopRegion.value = loopRegionFromDrag(
    loopDragStartFraction,
    loopDragStartFraction,
    props.timelineBars
  )
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

const onLoopPointerMove = (event: PointerEvent): void => {
  if (draftLoopRegion.value !== null) {
    draftLoopRegion.value = loopRegionFromDrag(
      loopDragStartFraction,
      readTrackFraction(event),
      props.timelineBars
    )
  }
}

const onLoopPointerUp = (): void => {
  if (draftLoopRegion.value !== null) {
    emit('setLoopRegion', draftLoopRegion.value)
  }
  draftLoopRegion.value = null
  isPickingLoop.value = false
}

const shownLoopRegion = computed(() => draftLoopRegion.value ?? props.loopRegion ?? null)
const loopRegionLabel = computed(() =>
  props.loopRegion ? describeLoopRegion(props.loopRegion) : ''
)

const isNamingSection = ref(false)
const sectionName = ref('')
const sectionBar = computed(() => Math.floor(props.playheadCycle))
const shownSections = computed(() => markersWithin(props.sectionMarkers ?? [], props.timelineBars))

const onSectionNamed = (): void => {
  if (sectionName.value.trim().length > 0) {
    emit('addSection', sectionBar.value, sectionName.value)
  }
  sectionName.value = ''
  isNamingSection.value = false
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
      ? `${props.timelineBars * cycleWidth.value}px`
      : `max(100%, ${props.timelineBars * cycleWidth.value}px)`,
  '--timeline-cycles': props.timelineBars,
  '--timeline-steps-per-cycle': props.stepsPerCycle,
  '--slider-playhead-line-opacity': showLanes.value ? 0 : 1,
  '--slider-playhead-extent': `calc(${showLanes.value ? (props.lanes?.length ?? 0) : 0} * (var(--spacing-3) + 1px) * ${laneHeightScale.value})`
}))

const cycleReadout = computed(() => `${Math.floor(props.playheadCycle) + 1}/${props.timelineBars}`)
const stepReadout = computed(() => {
  const fractionOfCycle = props.playheadCycle - Math.floor(props.playheadCycle)
  return `${Math.floor(fractionOfCycle * props.stepsPerCycle) + 1}/${props.stepsPerCycle}`
})
const timeReadout = computed(() => `${(props.playheadCycle / props.cyclesPerSecond).toFixed(1)}s`)
</script>

<template>
  <section
    class="strudel-timeline"
    aria-label="Timeline"
    :style="{ '--timeline-lane-scale': laneHeightScale }"
  >
    <div class="strudel-timeline__controls">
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
      <Toggle
        v-model="isPickingLoop"
        size="sm"
        title="Loop a section: drag across the timeline"
        aria-label="Loop a section"
      >
        <Repeat2 aria-hidden="true" />
      </Toggle>
      <Toggle
        v-model="isNamingSection"
        size="sm"
        title="Name a section at the playhead"
        aria-label="Name a section"
      >
        <Flag aria-hidden="true" />
      </Toggle>
      <button
        type="button"
        class="strudel-timeline__zoom"
        title="Zoom the timeline out"
        aria-label="Zoom out"
        :disabled="!canZoomOut"
        @click="changeZoom(-1)"
      >
        <ZoomOut aria-hidden="true" />
      </button>
      <button
        type="button"
        class="strudel-timeline__zoom"
        title="Zoom the timeline in"
        aria-label="Zoom in"
        :disabled="!canZoomIn"
        @click="changeZoom(1)"
      >
        <ZoomIn aria-hidden="true" />
      </button>
      <button
        v-if="showLanes"
        type="button"
        class="strudel-timeline__zoom"
        title="Change the height of the lanes"
        :aria-label="`Lane height ${laneHeightScale}x`"
        @click="cycleLaneHeight"
      >
        <MoveVertical aria-hidden="true" />
      </button>
      <form
        v-if="isNamingSection"
        class="strudel-timeline__section-form"
        @submit.prevent="onSectionNamed"
      >
        <Input
          v-model="sectionName"
          :maxlength="STRUDEL_SECTION_NAME_MAX_LENGTH"
          placeholder="Section name"
          :aria-label="`Name for the section at bar ${sectionBar + 1}`"
          @keydown.esc.prevent="isNamingSection = false"
        />
        <Button type="submit" size="sm" variant="secondary">Add at bar {{ sectionBar + 1 }}</Button>
      </form>
      <button
        v-if="loopRegion"
        type="button"
        class="strudel-timeline__region-chip"
        :title="`Looping ${loopRegionLabel}; click to loop the whole song`"
        :aria-label="`Looping ${loopRegionLabel}, clear`"
        @click="emit('setLoopRegion', null)"
      >
        {{ loopRegionLabel }}
        <X aria-hidden="true" />
      </button>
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
          <ol v-if="shownSections.length > 0" class="strudel-timeline__sections">
            <li
              v-for="section in shownSections"
              :key="section.bar"
              class="strudel-timeline__section"
              :style="{ left: `${(section.bar / timelineBars) * 100}%` }"
            >
              <button
                type="button"
                class="strudel-timeline__section-jump"
                :title="`Jump to ${section.name}, bar ${section.bar + 1}`"
                :aria-label="`Jump to ${section.name}, bar ${section.bar + 1}`"
                @click="emit('seek', section.bar)"
              >
                {{ section.name }}
              </button>
              <button
                type="button"
                class="strudel-timeline__section-remove"
                :title="`Remove ${section.name}`"
                :aria-label="`Remove section ${section.name}`"
                @click="emit('removeSection', section.bar)"
              >
                <X aria-hidden="true" />
              </button>
            </li>
          </ol>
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
          <div
            v-if="shownLoopRegion"
            class="strudel-timeline__region"
            aria-hidden="true"
            :style="{
              left: `${(shownLoopRegion.start / timelineBars) * 100}%`,
              width: `${((shownLoopRegion.end - shownLoopRegion.start) / timelineBars) * 100}%`
            }"
          ></div>
          <div
            v-if="isPickingLoop"
            class="strudel-timeline__loop-picker"
            data-testid="loop-picker"
            @pointerdown.stop.prevent="onLoopPointerDown"
            @pointermove.stop="onLoopPointerMove"
            @pointerup.stop="onLoopPointerUp"
            @pointercancel.stop="onLoopPointerUp"
          ></div>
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

.strudel-timeline__region {
  position: absolute;
  inset-block: 0;
  z-index: 1;
  pointer-events: none;
  background: color-mix(in srgb, var(--color-primary) 18%, transparent);
  border-inline: var(--spacing-px) solid var(--color-primary);
}

.strudel-timeline__loop-picker {
  position: absolute;
  inset: 0;
  z-index: 3;
  cursor: col-resize;
  touch-action: none;
}

.strudel-timeline__zoom {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--spacing-5);
  height: var(--spacing-5);
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--color-muted-foreground);
  cursor: pointer;
}

.strudel-timeline__zoom:hover:not(:disabled) {
  color: var(--color-foreground);
}

.strudel-timeline__zoom:disabled {
  opacity: 0.4;
  cursor: default;
}

.strudel-timeline__zoom svg {
  width: var(--spacing-4);
  height: var(--spacing-4);
}

.strudel-timeline__section-form {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
}

.strudel-timeline__sections {
  position: relative;
  height: var(--spacing-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.strudel-timeline__section {
  position: absolute;
  top: 0;
  display: flex;
  align-items: center;
  max-width: 12rem;
  border-left: var(--spacing-px) solid var(--color-primary);
  font-size: var(--font-size-xs);
}

.strudel-timeline__section-jump,
.strudel-timeline__section-remove {
  overflow: hidden;
  padding: 0 var(--spacing-1);
  border: 0;
  background: none;
  color: var(--color-foreground);
  font: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.strudel-timeline__section-remove {
  display: none;
  color: var(--color-muted-foreground);
}

.strudel-timeline__section:hover .strudel-timeline__section-remove,
.strudel-timeline__section:focus-within .strudel-timeline__section-remove {
  display: inline-flex;
}

.strudel-timeline__section-remove svg {
  width: var(--spacing-3);
  height: var(--spacing-3);
}

.strudel-timeline__region-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  padding: 0 var(--spacing-2);
  border: var(--spacing-px) solid var(--color-primary);
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--color-foreground);
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.strudel-timeline__region-chip svg {
  width: var(--spacing-3);
  height: var(--spacing-3);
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
  --timeline-lane-height: calc((var(--spacing-3) + 1px) * var(--timeline-lane-scale, 1));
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
  height: var(--timeline-lane-height);
}

.strudel-timeline__lane-name {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  height: var(--timeline-lane-height);
  padding: 0 var(--spacing-2) 1px 0;
  overflow: hidden;
  border: 0;
  background: none;
  color: inherit;
  font-size: var(--font-size-xs);
  line-height: var(--timeline-lane-height);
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
  height: calc(var(--timeline-lane-height) - 1px);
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
