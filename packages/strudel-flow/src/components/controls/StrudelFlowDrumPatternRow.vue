<script setup lang="ts">
import { computed, ref } from 'vue'
import { STRUDEL_FLOW_DRUM_EXTRA_KNOBS } from '../../config'
import { readStrudelFlowDrumSteps, writeStrudelFlowDrumSteps } from '../../drumPattern'
import {
  readStrudelFlowDrumExtras,
  readStrudelFlowDrumLevel,
  writeStrudelFlowDrumExtras,
  writeStrudelFlowDrumNumber
} from '../../drumRow'
import type { StrudelFlowDrumRow, StrudelFlowSampleGroup } from '../../types'
import StrudelFlowKnob from './StrudelFlowKnob.vue'
import StrudelFlowSamplePicker from './StrudelFlowSamplePicker.vue'
import '../../styles/drumKit.scss'

const LEVEL_KNOB = { min: 0, max: 1.5, step: 0.01 }
const DEFAULT_LEVEL = 1

const props = defineProps<{
  row: StrudelFlowDrumRow
  rowNumber: number
  soundGroups: StrudelFlowSampleGroup[]
  showText: boolean
}>()

const emit = defineEmits<{
  update: [patch: Partial<StrudelFlowDrumRow>]
}>()

const pattern = computed(() => props.row.pattern ?? '')
const bars = computed(() => readStrudelFlowDrumSteps(pattern.value))
const level = computed(() => readStrudelFlowDrumLevel(props.row.level ?? ''))
const extras = computed(() => readStrudelFlowDrumExtras(props.row.extras ?? ''))

const page = ref(0)
const currentPage = computed(() => Math.min(page.value, (bars.value?.length ?? 1) - 1))
const currentBar = computed(() => bars.value?.[currentPage.value] ?? [])

// A level written as a pattern is shown on the steps it sits on, one bar of it at a time.
const stepLevels = computed(() => {
  const levelBars = level.value.kind === 'steps' ? level.value.bars : null
  return levelBars?.[currentPage.value % levelBars.length] ?? null
})

// Each step fills in proportion to the loudest step of the pattern, so a quiet pattern still reads.
const loudestStep = computed(() =>
  level.value.kind === 'steps'
    ? Math.max(...level.value.bars.flat().map((value) => value ?? 0), Number.EPSILON)
    : 1
)

const levelOfStep = (step: number): number | null => {
  const value = stepLevels.value?.[step] ?? null
  return value === null ? null : value / loudestStep.value
}

const isTextOnly = computed(() => props.showText || bars.value === null)

const toggleStep = (step: number): void => {
  const current = bars.value
  if (current === null) {
    return
  }
  const toggled = current.map((bar, barIndex) =>
    barIndex === currentPage.value
      ? bar.map((word, index) => (index === step ? (word === null ? props.row.sound : null) : word))
      : bar
  )
  emit('update', { pattern: writeStrudelFlowDrumSteps(toggled) })
}

const escapeForPattern = (word: string): string => word.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')

const changeSound = (sound: string): void => {
  const previous = props.row.sound
  emit('update', {
    sound,
    pattern: pattern.value.replace(
      new RegExp(`(?<![\\w])${escapeForPattern(previous)}(?![\\w])`, 'g'),
      sound
    )
  })
}

const changeLevel = (value: number): void => {
  emit('update', { level: writeStrudelFlowDrumNumber(value) })
}

const changeExtra = (index: number, value: number): void => {
  const knobs = extras.value ?? []
  emit('update', {
    extras: writeStrudelFlowDrumExtras(
      knobs.map((knob, knobIndex) => (knobIndex === index ? { ...knob, value } : knob))
    )
  })
}

const onText = (key: 'pattern' | 'level' | 'extras', event: Event): void => {
  if (event.target instanceof HTMLInputElement) {
    emit('update', { [key]: event.target.value })
  }
}
</script>

<template>
  <div class="strudel-flow-drum-row">
    <StrudelFlowSamplePicker
      class="strudel-flow-drum-row__sound"
      :label="`Drum ${rowNumber} sound`"
      :model-value="row.sound"
      :groups="soundGroups"
      @update:model-value="changeSound"
    />

    <div v-if="!isTextOnly" class="strudel-flow-drum-row__lane">
      <div class="strudel-flow-drum-row__steps" role="group" :aria-label="`${row.sound} steps`">
        <button
          v-for="(word, step) in currentBar"
          :key="step"
          type="button"
          class="strudel-flow-drum-row__step nodrag"
          :class="{ 'strudel-flow-drum-row__step--on': word !== null }"
          :style="levelOfStep(step) === null ? undefined : { '--step-level': levelOfStep(step) }"
          :aria-pressed="word !== null"
          :aria-label="`${row.sound} step ${step + 1}`"
          @click="toggleStep(step)"
        />
      </div>
      <div
        v-if="bars !== null && bars.length > 1"
        class="strudel-flow-drum-row__pages"
        role="group"
        :aria-label="`${row.sound} bars`"
      >
        <button
          v-for="(_, barIndex) in bars"
          :key="barIndex"
          type="button"
          class="strudel-flow-drum-row__page nodrag"
          :class="{ 'strudel-flow-drum-row__page--on': barIndex === currentPage }"
          :aria-pressed="barIndex === currentPage"
          :aria-label="`${row.sound} bar ${barIndex + 1}`"
          @click="page = barIndex"
        >
          {{ barIndex + 1 }}
        </button>
      </div>
    </div>

    <label v-else class="strudel-flow-field strudel-flow-drum-row__text">
      <span class="strudel-flow-field__label">Pattern</span>
      <input class="input nodrag" :value="pattern" @change="onText('pattern', $event)" />
    </label>

    <div class="strudel-flow-drum-row__controls">
      <template v-if="!isTextOnly">
        <StrudelFlowKnob
          v-if="level.kind === 'number' || row.level === undefined"
          compact
          label="Level"
          :model-value="level.kind === 'number' ? level.value : DEFAULT_LEVEL"
          v-bind="LEVEL_KNOB"
          @update:model-value="changeLevel"
        />
        <StrudelFlowKnob
          v-for="(extra, extraIndex) in extras ?? []"
          :key="extra.name"
          compact
          :label="STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name].label"
          :model-value="extra.value"
          :min="STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name].min"
          :max="STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name].max"
          :step="STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name].step"
          @update:model-value="changeExtra(extraIndex, $event)"
        />
      </template>
      <label
        v-if="isTextOnly || level.kind === 'text'"
        class="strudel-flow-field strudel-flow-drum-row__text"
      >
        <span class="strudel-flow-field__label">Level</span>
        <input class="input nodrag" :value="row.level ?? ''" @change="onText('level', $event)" />
      </label>
      <label
        v-if="isTextOnly || extras === null"
        class="strudel-flow-field strudel-flow-drum-row__text"
      >
        <span class="strudel-flow-field__label">Extras</span>
        <input class="input nodrag" :value="row.extras ?? ''" @change="onText('extras', $event)" />
      </label>
    </div>
  </div>
</template>
