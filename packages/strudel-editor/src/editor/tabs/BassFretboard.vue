<script setup lang="ts">
import { computed } from 'vue'
import {
  BASS_FRET_COUNT,
  BASS_OPEN_STRING_MIDI,
  fretPositions,
  midiToNoteName
} from '@webgamekit/bass-midi'

const props = defineProps<{
  /** The note sounding now, or null between notes. */
  heardMidi: number | null
  /** Notes that just finished, newest first. */
  recentMidis: number[]
}>()

const NUT_X = 30
const FRET_WIDTH = 16
const TOP_Y = 8
const STRING_GAP = 20
const DOT_RADIUS = 7
const STRING_LABEL_X = 4
const OPEN_STRING_X = NUT_X - 9
const BOARD_RIGHT = NUT_X + BASS_FRET_COUNT * FRET_WIDTH
const STRING_COUNT = BASS_OPEN_STRING_MIDI.length
const BOARD_BOTTOM = TOP_Y + (STRING_COUNT - 1) * STRING_GAP
const FRET_NUMBER_Y = BOARD_BOTTOM + 16
const VIEW_BOX = `0 0 ${BOARD_RIGHT + 4} ${FRET_NUMBER_Y + 4}`
const INLAY_FRETS = [3, 5, 7, 9, 15, 17, 19, 21]
const DOUBLE_INLAY_FRETS = [12, 24]
const RECENT_OPACITY_START = 0.55
const RECENT_OPACITY_STEP = 0.08

/**
 * Vertical position of a string, with the low E at the bottom as in tablature.
 * @param stringIndex 0 for the low E string.
 * @returns The y coordinate in the SVG's view box.
 */
const stringY = (stringIndex: number): number =>
  TOP_Y + (STRING_COUNT - 1 - stringIndex) * STRING_GAP

const fretLineX = (fret: number): number => NUT_X + fret * FRET_WIDTH

const noteX = (fret: number): number =>
  fret === 0 ? OPEN_STRING_X : NUT_X + (fret - 0.5) * FRET_WIDTH

const strings = BASS_OPEN_STRING_MIDI.map((openStringMidi, stringIndex) => ({
  y: stringY(stringIndex),
  label: midiToNoteName(openStringMidi).replace(/\d+$/, '')
}))

const fretLines = Array.from({ length: BASS_FRET_COUNT }, (_, fretIndex) =>
  fretLineX(fretIndex + 1)
)

const middleY = (TOP_Y + BOARD_BOTTOM) / 2

const inlays = [
  ...INLAY_FRETS.map((fret) => ({ x: noteX(fret), y: middleY })),
  ...DOUBLE_INLAY_FRETS.flatMap((fret) => [
    { x: noteX(fret), y: TOP_Y + STRING_GAP / 2 },
    { x: noteX(fret), y: BOARD_BOTTOM - STRING_GAP / 2 }
  ])
]

const fretNumbers = [...INLAY_FRETS, ...DOUBLE_INLAY_FRETS].map((fret) => ({
  fret,
  x: noteX(fret)
}))

const toDots = (midiNote: number) =>
  fretPositions(midiNote).map(({ stringIndex, fret }) => ({
    key: `${stringIndex}-${fret}`,
    x: noteX(fret),
    y: stringY(stringIndex)
  }))

const heardDots = computed(() => (props.heardMidi === null ? [] : toDots(props.heardMidi)))

const recentDots = computed(() =>
  props.recentMidis.flatMap((midiNote, recency) =>
    toDots(midiNote).map((dot) => ({
      ...dot,
      key: `${recency}-${dot.key}`,
      opacity: Math.max(RECENT_OPACITY_START - recency * RECENT_OPACITY_STEP, 0)
    }))
  )
)

const description = computed(() =>
  props.heardMidi === null
    ? 'Bass fretboard, no note sounding'
    : `Bass fretboard showing where ${midiToNoteName(props.heardMidi)} is played`
)
</script>

<template>
  <svg class="strudel-fretboard" :viewBox="VIEW_BOX" role="img" :aria-label="description">
    <line
      v-for="fretX in fretLines"
      :key="fretX"
      class="strudel-fretboard__fret"
      :x1="fretX"
      :x2="fretX"
      :y1="TOP_Y"
      :y2="BOARD_BOTTOM"
    />
    <circle
      v-for="inlay in inlays"
      :key="`${inlay.x}-${inlay.y}`"
      class="strudel-fretboard__inlay"
      :cx="inlay.x"
      :cy="inlay.y"
      r="2"
    />
    <line class="strudel-fretboard__nut" :x1="NUT_X" :x2="NUT_X" :y1="TOP_Y" :y2="BOARD_BOTTOM" />
    <g v-for="string in strings" :key="string.label">
      <line
        class="strudel-fretboard__string"
        :x1="NUT_X"
        :x2="BOARD_RIGHT"
        :y1="string.y"
        :y2="string.y"
      />
      <text class="strudel-fretboard__label" :x="STRING_LABEL_X" :y="string.y + 4">
        {{ string.label }}
      </text>
    </g>
    <text
      v-for="number in fretNumbers"
      :key="number.fret"
      class="strudel-fretboard__label"
      :x="number.x"
      :y="FRET_NUMBER_Y"
      text-anchor="middle"
    >
      {{ number.fret }}
    </text>
    <circle
      v-for="dot in recentDots"
      :key="dot.key"
      class="strudel-fretboard__recent"
      :cx="dot.x"
      :cy="dot.y"
      :r="DOT_RADIUS"
      :fill-opacity="dot.opacity"
    />
    <circle
      v-for="dot in heardDots"
      :key="dot.key"
      class="strudel-fretboard__heard"
      :cx="dot.x"
      :cy="dot.y"
      :r="DOT_RADIUS"
    />
  </svg>
</template>

<style scoped>
.strudel-fretboard {
  width: 100%;
  height: auto;
}

.strudel-fretboard__fret {
  stroke: var(--color-border);
}

.strudel-fretboard__nut {
  stroke: var(--color-foreground);
  stroke-width: 3;
}

.strudel-fretboard__string {
  stroke: var(--color-muted-foreground);
}

.strudel-fretboard__inlay {
  fill: var(--color-border);
}

.strudel-fretboard__label {
  fill: var(--color-muted-foreground);
  font-family: var(--font-mono);
  font-size: 10px;
}

.strudel-fretboard__recent {
  fill: var(--color-muted-foreground);
}

.strudel-fretboard__heard {
  fill: var(--color-primary);
  stroke: var(--color-background);
  stroke-width: 1.5;
}
</style>
