<script setup lang="ts">
import { computed } from 'vue'
import { formatFretPosition, FRET_COUNT, INSTRUMENTS, midiToNoteName } from '@webgamekit/bass-midi'
import type { FretPosition, Instrument } from '@webgamekit/bass-midi'

const props = defineProps<{
  instrument: Instrument
  /** Where to mark the note sounding now; empty between notes. */
  positions: FretPosition[]
  /** The one the note is taken to be played at; the other positions are drawn fainter. */
  playedPosition?: FretPosition | null
}>()

const NUT_X = 30
const FRET_WIDTH = 16
const TOP_Y = 8
const STRING_GAP = 20
const DOT_RADIUS = 7
const STRING_LABEL_X = 4
const OPEN_STRING_X = NUT_X - 9
const BOARD_RIGHT = NUT_X + FRET_COUNT * FRET_WIDTH
const INSTRUMENT_NAMES = { bass: 'Bass', guitar: 'Guitar' }
const INLAY_FRETS = [3, 5, 7, 9, 15, 17, 19, 21]
const DOUBLE_INLAY_FRETS = [12, 24]

const stringCount = computed(() => INSTRUMENTS[props.instrument].openStringMidi.length)
const boardBottom = computed(() => TOP_Y + (stringCount.value - 1) * STRING_GAP)
const fretNumberY = computed(() => boardBottom.value + 16)
const viewBox = computed(() => `0 0 ${BOARD_RIGHT + 4} ${fretNumberY.value + 4}`)

/**
 * Vertical position of a string, with the lowest at the bottom as in tablature.
 * @param stringIndex 0 for the lowest string.
 * @returns The y coordinate in the SVG's view box.
 */
const stringY = (stringIndex: number): number =>
  TOP_Y + (stringCount.value - 1 - stringIndex) * STRING_GAP

const fretLineX = (fret: number): number => NUT_X + fret * FRET_WIDTH

const noteX = (fret: number): number =>
  fret === 0 ? OPEN_STRING_X : NUT_X + (fret - 0.5) * FRET_WIDTH

const strings = computed(() =>
  INSTRUMENTS[props.instrument].stringNames.map((label, stringIndex) => ({
    y: stringY(stringIndex),
    label
  }))
)

const fretLines = Array.from({ length: FRET_COUNT }, (_, fretIndex) => fretLineX(fretIndex + 1))

const inlays = computed(() => [
  ...INLAY_FRETS.map((fret) => ({ x: noteX(fret), y: (TOP_Y + boardBottom.value) / 2 })),
  ...DOUBLE_INLAY_FRETS.flatMap((fret) => [
    { x: noteX(fret), y: TOP_Y + STRING_GAP / 2 },
    { x: noteX(fret), y: boardBottom.value - STRING_GAP / 2 }
  ])
])

const fretNumbers = [...INLAY_FRETS, ...DOUBLE_INLAY_FRETS].map((fret) => ({
  fret,
  x: noteX(fret)
}))

const isPlayed = ({ stringIndex, fret }: FretPosition): boolean =>
  !props.playedPosition ||
  (props.playedPosition.stringIndex === stringIndex && props.playedPosition.fret === fret)

const heardDots = computed(() =>
  props.positions.map((position) => ({
    key: `${position.stringIndex}-${position.fret}`,
    x: noteX(position.fret),
    y: stringY(position.stringIndex),
    isOther: !isPlayed(position)
  }))
)

const label = (position: FretPosition): string => formatFretPosition(position, props.instrument)

const description = computed(() => {
  const board = `${INSTRUMENT_NAMES[props.instrument]} fretboard`
  if (props.positions.length === 0) return `${board}, no note sounding`
  const played =
    props.playedPosition && props.positions.length > 1
      ? `, played at ${label(props.playedPosition)}`
      : ''
  return `${board} marking ${props.positions.map(label).join(', ')}${played}`
})
</script>

<template>
  <svg class="strudel-fretboard" :viewBox="viewBox" role="img" :aria-label="description">
    <line
      v-for="fretX in fretLines"
      :key="fretX"
      class="strudel-fretboard__fret"
      :x1="fretX"
      :x2="fretX"
      :y1="TOP_Y"
      :y2="boardBottom"
    />
    <circle
      v-for="inlay in inlays"
      :key="`${inlay.x}-${inlay.y}`"
      class="strudel-fretboard__inlay"
      :cx="inlay.x"
      :cy="inlay.y"
      r="2"
    />
    <line class="strudel-fretboard__nut" :x1="NUT_X" :x2="NUT_X" :y1="TOP_Y" :y2="boardBottom" />
    <g v-for="string in strings" :key="string.y">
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
      :y="fretNumberY"
      text-anchor="middle"
    >
      {{ number.fret }}
    </text>
    <circle
      v-for="dot in heardDots"
      :key="dot.key"
      class="strudel-fretboard__heard"
      :class="{ 'strudel-fretboard__heard--other': dot.isOther }"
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
  font-family: var(--strudel-bass-note-font, var(--font-mono));
  font-size: 10px;
}

.strudel-fretboard__heard {
  fill: var(--color-primary);
  stroke: var(--color-background);
  stroke-width: 1.5;
}

.strudel-fretboard__heard--other {
  fill-opacity: 0.3;
}
</style>
