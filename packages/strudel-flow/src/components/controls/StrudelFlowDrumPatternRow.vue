<script setup lang="ts">
import { computed, ref } from 'vue'
import { STRUDEL_FLOW_DRUM_EXTRA_KNOBS, STRUDEL_FLOW_DRUM_LEVEL_WAVES } from '../../config'
import { readStrudelFlowDrumSteps, writeStrudelFlowDrumSteps } from '../../drumPattern'
import {
  addStrudelFlowDrumExtra,
  listStrudelFlowDrumExtraChoices,
  readStrudelFlowDrumExtras,
  removeStrudelFlowDrumExtra,
  readStrudelFlowDrumLevel,
  writeStrudelFlowDrumExtras,
  writeStrudelFlowDrumNumber,
  writeStrudelFlowDrumSignal
} from '../../drumRow'
import type { StrudelFlowDrumRow, StrudelFlowSampleGroup } from '../../types'
import StrudelFlowAddKnob from './StrudelFlowAddKnob.vue'
import StrudelFlowMachineKnob from './StrudelFlowMachineKnob.vue'
import StrudelFlowSamplePicker from './StrudelFlowSamplePicker.vue'
import '../../styles/machineFaceplate.scss'
import '../../styles/drumKit.scss'

const LEVEL_KNOB = { label: 'Level', min: 0, max: 1.5 }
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

const positionOf = (value: number, { min, max }: { min: number; max: number }): number =>
  Math.min(1, Math.max(0, (value - min) / (max - min)))

const valueAt = (
  position: number,
  { min, max, step }: { min: number; max: number; step?: number }
): number => {
  const value = min + position * (max - min)
  return step === undefined ? Math.round(value * 100) / 100 : Math.round(value / step) * step
}

const changeLevel = (value: number): void => {
  emit('update', { level: writeStrudelFlowDrumNumber(value) })
}

const changeSignal = (patch: { wave?: string; low?: number; high?: number }): void => {
  const current = level.value
  if (current.kind === 'signal') {
    const { wave, low, high } = { ...current, ...patch }
    emit('update', { level: writeStrudelFlowDrumSignal(wave, low, high) })
  }
}

const nextWave = (wave: string): string =>
  STRUDEL_FLOW_DRUM_LEVEL_WAVES[
    (STRUDEL_FLOW_DRUM_LEVEL_WAVES.findIndex((candidate) => candidate === wave) + 1) %
      STRUDEL_FLOW_DRUM_LEVEL_WAVES.length
  ] ?? wave

const changeExtra = (index: number, value: number): void => {
  const knobs = extras.value ?? []
  emit('update', {
    extras: writeStrudelFlowDrumExtras(
      knobs.map((knob, knobIndex) => (knobIndex === index ? { ...knob, value } : knob))
    )
  })
}

const addExtra = (name: string): void => {
  emit('update', {
    extras: writeStrudelFlowDrumExtras(addStrudelFlowDrumExtra(extras.value ?? [], name))
  })
}

const removeExtra = (name: string): void => {
  emit('update', {
    extras: writeStrudelFlowDrumExtras(removeStrudelFlowDrumExtra(extras.value ?? [], name))
  })
}

const onText = (key: 'pattern' | 'level' | 'extras', event: Event): void => {
  if (event.target instanceof HTMLInputElement) {
    emit('update', { [key]: event.target.value })
  }
}
</script>

<template>
  <div class="strudel-flow-machine__row strudel-flow-drum-row">
    <div class="strudel-flow-drum-row__sound">
      <StrudelFlowSamplePicker
        :label="`Drum ${rowNumber} sound`"
        :model-value="row.sound"
        :groups="soundGroups"
        @update:model-value="changeSound"
      />
    </div>

    <div v-if="!isTextOnly" class="strudel-flow-drum-row__lane">
      <div class="strudel-flow-drum-row__steps" role="group" :aria-label="`${row.sound} steps`">
        <button
          v-for="(word, step) in currentBar"
          :key="step"
          type="button"
          :class="[
            'strudel-flow-machine__step',
            'nodrag',
            {
              'strudel-flow-machine__step--1': word !== null,
              'strudel-flow-machine__step--group-start': step % 4 === 0,
              [`strudel-flow-machine__step--group-${Math.floor(step / 4) % 4}`]: true,
              'strudel-flow-drum-row__step--leveled': word !== null && levelOfStep(step) !== null
            }
          ]"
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
        ></button>
      </div>
    </div>

    <label v-else class="strudel-flow-field strudel-flow-drum-row__text">
      <span class="strudel-flow-field__label">Pattern</span>
      <input class="input nodrag" :value="pattern" @change="onText('pattern', $event)" />
    </label>

    <div class="strudel-flow-drum-row__controls">
      <template v-if="!isTextOnly">
        <StrudelFlowMachineKnob
          v-if="level.kind === 'number' || row.level === undefined"
          small
          :label="LEVEL_KNOB.label"
          :position="positionOf(level.kind === 'number' ? level.value : DEFAULT_LEVEL, LEVEL_KNOB)"
          :value-text="String(level.kind === 'number' ? level.value : DEFAULT_LEVEL)"
          @update:position="changeLevel(valueAt($event, LEVEL_KNOB))"
        />
        <template v-if="level.kind === 'signal'">
          <button
            type="button"
            class="strudel-flow-drum-row__wave nodrag"
            :aria-label="`${row.sound} level signal, ${level.wave}`"
            @click="changeSignal({ wave: nextWave(level.wave) })"
          >
            {{ level.wave }}
          </button>
          <StrudelFlowMachineKnob
            small
            label="From"
            :position="positionOf(level.low, LEVEL_KNOB)"
            :value-text="String(level.low)"
            @update:position="changeSignal({ low: valueAt($event, LEVEL_KNOB) })"
          />
          <StrudelFlowMachineKnob
            small
            label="To"
            :position="positionOf(level.high, LEVEL_KNOB)"
            :value-text="String(level.high)"
            @update:position="changeSignal({ high: valueAt($event, LEVEL_KNOB) })"
          />
        </template>
        <StrudelFlowMachineKnob
          v-for="(extra, extraIndex) in extras ?? []"
          :key="extra.name"
          small
          removable
          :label="STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name].label"
          :position="positionOf(extra.value, STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name])"
          :value-text="String(extra.value)"
          @update:position="
            changeExtra(extraIndex, valueAt($event, STRUDEL_FLOW_DRUM_EXTRA_KNOBS[extra.name]))
          "
          @remove="removeExtra(extra.name)"
        />
        <StrudelFlowAddKnob
          v-if="extras !== null"
          small
          :choices="listStrudelFlowDrumExtraChoices(extras)"
          @add="addExtra"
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
