<script setup lang="ts">
import { computed } from 'vue'
import {
  STRUDEL_FLOW_DRUM_BANKS,
  STRUDEL_FLOW_DRUM_SOUND_GROUPS,
  STRUDEL_FLOW_MAX_DRUM_ROWS,
  STRUDEL_FLOW_NEW_DRUM_SOUNDS,
  STRUDEL_FLOW_PAD_MODIFIER_OPTIONS,
  STRUDEL_FLOW_STEP_COUNT
} from '../../config'
import { createStrudelFlowDrumRow } from '../../nodeDefaults'
import type { StrudelFlowBeatsData, StrudelFlowDrumRow, StrudelFlowSampleGroup } from '../../types'
import StrudelFlowAccordion from './StrudelFlowAccordion.vue'
import '../../styles/machineFaceplate.scss'
import StrudelFlowDrumPatternRow from './StrudelFlowDrumPatternRow.vue'
import StrudelFlowSamplePicker from './StrudelFlowSamplePicker.vue'
import StrudelFlowStepper from './StrudelFlowStepper.vue'

const props = defineProps<{
  data: StrudelFlowBeatsData
  sampleGroups?: StrudelFlowSampleGroup[]
}>()

const emit = defineEmits<{
  update: [data: StrudelFlowBeatsData]
}>()

const visibleSteps = computed(() =>
  Array.from({ length: props.data.steps }, (_, stepIndex) => stepIndex)
)

const DRUM_SOUNDS = new Set(STRUDEL_FLOW_DRUM_SOUND_GROUPS.flatMap((group) => group.sounds))

// The host's full library follows the drum shortlist, minus what the shortlist already names.
const libraryGroups = computed<StrudelFlowSampleGroup[]>(() =>
  (props.sampleGroups ?? [])
    .map((group) => ({
      label: group.label,
      samples: group.samples.filter((sample) => !DRUM_SOUNDS.has(sample.value))
    }))
    .filter((group) => group.samples.length > 0)
)

const toSamples = (sounds: string[]): StrudelFlowSampleGroup['samples'] =>
  sounds.map((sound) => ({ value: sound, label: sound }))

const soundGroups = computed<StrudelFlowSampleGroup[]>(() => [
  ...STRUDEL_FLOW_DRUM_SOUND_GROUPS.map((group) => ({
    label: group.label,
    samples: toSamples(group.sounds)
  })),
  ...libraryGroups.value
])

const update = (patch: Partial<StrudelFlowBeatsData>): void => {
  emit('update', { ...props.data, ...patch })
}

const updateRow = (rowIndex: number, patch: Partial<StrudelFlowDrumRow>): void => {
  update({
    rows: props.data.rows.map((row, index) => (index === rowIndex ? { ...row, ...patch } : row))
  })
}

const toggleStep = (rowIndex: number, stepIndex: number): void => {
  const row = props.data.rows[rowIndex]
  if (row !== undefined) {
    updateRow(rowIndex, {
      steps: row.steps.map((isHit, index) => (index === stepIndex ? !isHit : isHit))
    })
  }
}

const setModifier = (rowIndex: number, stepIndex: number, event: Event): void => {
  const row = props.data.rows[rowIndex]
  if (row === undefined || !(event.target instanceof HTMLSelectElement)) {
    return
  }
  const modifier = event.target.value
  updateRow(rowIndex, {
    modifiers: Object.fromEntries([
      ...Object.entries(row.modifiers).filter(([step]) => Number(step) !== stepIndex),
      ...(modifier.length > 0 ? [[stepIndex, modifier]] : [])
    ])
  })
}

const nextSound = (rows: StrudelFlowDrumRow[]): string =>
  STRUDEL_FLOW_NEW_DRUM_SOUNDS.find((sound) => !rows.some((row) => row.sound === sound)) ??
  STRUDEL_FLOW_NEW_DRUM_SOUNDS[0]

const banks = computed(() =>
  props.data.bank === undefined || STRUDEL_FLOW_DRUM_BANKS.includes(props.data.bank)
    ? STRUDEL_FLOW_DRUM_BANKS
    : [props.data.bank, ...STRUDEL_FLOW_DRUM_BANKS]
)

const onBankChange = (event: Event): void => {
  if (event.target instanceof HTMLSelectElement) {
    update({ bank: event.target.value })
  }
}

const setTrackCount = (trackCount: number): void => {
  const rows =
    trackCount <= props.data.rows.length
      ? props.data.rows.slice(0, trackCount)
      : Array.from({ length: trackCount - props.data.rows.length }).reduce<StrudelFlowDrumRow[]>(
          (current) => [...current, createStrudelFlowDrumRow(nextSound(current))],
          props.data.rows
        )
  update({ rows })
}

const isKit = computed(() => props.data.bank !== undefined)
</script>

<template>
  <div class="strudel-flow-beats">
    <div
      :class="[
        'strudel-flow-beats__tracks',
        { 'strudel-flow-machine strudel-flow-machine--cream': isKit }
      ]"
      role="group"
      aria-label="Drum tracks"
    >
      <p v-if="isKit" class="strudel-flow-machine__name">Drum kit</p>
      <template v-for="(row, rowIndex) in data.rows" :key="rowIndex">
        <StrudelFlowDrumPatternRow
          v-if="row.pattern !== undefined"
          :row="row"
          :row-number="rowIndex + 1"
          :sound-groups="soundGroups"
          :show-text="data.showText === true"
          @update="updateRow(rowIndex, $event)"
        />
        <div v-else class="strudel-flow-beats__track">
          <StrudelFlowSamplePicker
            :label="`Track ${rowIndex + 1} sound`"
            :model-value="row.sound"
            :groups="soundGroups"
            @update:model-value="updateRow(rowIndex, { sound: $event })"
          />
          <div class="strudel-flow-beats__steps" :style="{ '--beats-steps': data.steps }">
            <div
              v-for="stepIndex in visibleSteps"
              :key="stepIndex"
              class="strudel-flow-pad__column"
            >
              <button
                type="button"
                class="strudel-flow-pad__cell nodrag"
                :class="{ 'strudel-flow-pad__cell--on': row.steps[stepIndex] }"
                :aria-pressed="row.steps[stepIndex] === true"
                :aria-label="`${row.sound} step ${stepIndex + 1}`"
                :title="`${row.sound} step ${stepIndex + 1}`"
                @click="toggleStep(rowIndex, stepIndex)"
              />
              <span
                v-if="data.showModifiers"
                class="strudel-flow-select strudel-flow-pad__modifier"
              >
                <select
                  class="nodrag"
                  :value="row.modifiers[stepIndex] ?? ''"
                  :aria-label="`${row.sound} step ${stepIndex + 1} variation`"
                  @change="setModifier(rowIndex, stepIndex, $event)"
                >
                  <option
                    v-for="modifier in STRUDEL_FLOW_PAD_MODIFIER_OPTIONS"
                    :key="modifier.value"
                    :value="modifier.value"
                  >
                    {{ modifier.value || '○' }}
                  </option>
                </select>
              </span>
            </div>
          </div>
        </div>
      </template>
    </div>

    <StrudelFlowAccordion
      :badge="String(data.rows.length)"
      summary="Shape"
      :meta="`${data.steps} steps`"
    >
      <div class="strudel-flow-accordion__row">
        <StrudelFlowStepper
          label="Steps"
          :model-value="data.steps"
          :min="1"
          :max="STRUDEL_FLOW_STEP_COUNT"
          @update:model-value="update({ steps: $event })"
        />
        <StrudelFlowStepper
          label="Tracks"
          :model-value="data.rows.length"
          :min="1"
          :max="STRUDEL_FLOW_MAX_DRUM_ROWS"
          @update:model-value="setTrackCount"
        />
        <label v-if="data.bank !== undefined" class="strudel-flow-field">
          <span class="strudel-flow-field__label">Bank</span>
          <select class="nodrag" :value="data.bank" aria-label="Drum bank" @change="onBankChange">
            <option v-for="bank in banks" :key="bank" :value="bank">{{ bank }}</option>
          </select>
        </label>
        <div class="strudel-flow-field">
          <span class="strudel-flow-field__label">Text</span>
          <button
            type="button"
            role="switch"
            class="strudel-flow-switch nodrag"
            :aria-checked="data.showText === true"
            aria-label="Show drums as text"
            @click="update({ showText: data.showText !== true })"
          >
            <span class="strudel-flow-switch__thumb" aria-hidden="true" />
          </button>
        </div>
        <div class="strudel-flow-field">
          <span class="strudel-flow-field__label">Modifiers</span>
          <button
            type="button"
            role="switch"
            class="strudel-flow-switch nodrag"
            :aria-checked="data.showModifiers"
            aria-label="Show step modifiers"
            @click="update({ showModifiers: !data.showModifiers })"
          >
            <span class="strudel-flow-switch__thumb" aria-hidden="true" />
          </button>
        </div>
      </div>
    </StrudelFlowAccordion>
  </div>
</template>
