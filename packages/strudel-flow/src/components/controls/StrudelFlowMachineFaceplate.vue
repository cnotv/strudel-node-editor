<script setup lang="ts">
import { computed } from 'vue'
import '../../styles/machineFaceplate.scss'
import { getEnvelopePoints } from '../../envelopeShape'
import { formatStrudelFlowKnobValue } from '../../nodePatterns'
import {
  machinePositionToValue,
  machineValueToPosition,
  snapMachineValue
} from '../../machines/machineCurve'
import {
  machineStepKey,
  nextMachineStepState,
  readMachineRowSteps
} from '../../machines/machineSteps'
import type {
  MachineControl,
  MachineDefinition,
  MachineSequencerRow,
  MachineSwitch,
  MachineValues
} from '../../machines/types'

const props = defineProps<{
  definition: MachineDefinition
  values: MachineValues
}>()

const emit = defineEmits<{
  change: [controlId: string, value: number]
}>()

const KNOB_START_ANGLE = -135
const KNOB_ANGLE_RANGE = 270
const KNOB_POSITION_STEPS = 1000
const STEPS_PER_GROUP = 4
const DISPLAY_WIDTH = 160
const DISPLAY_HEIGHT = 56
const DISPLAY_PADDING = 4

const readValue = (control: MachineControl): number =>
  props.values[control.id] ?? control.defaultValue

const readPosition = (control: MachineControl): number =>
  machineValueToPosition(control, readValue(control))

const pointerStyle = (control: MachineControl): { transform: string } => ({
  transform: `rotate(${KNOB_START_ANGLE + readPosition(control) * KNOB_ANGLE_RANGE}deg)`
})

const onKnobInput = (control: MachineControl, event: Event): void => {
  const rangeInput = event.target
  if (rangeInput instanceof HTMLInputElement) {
    const value = machinePositionToValue(control, Number(rangeInput.value))
    emit('change', control.id, snapMachineValue(control, value))
  }
}

const readRowSteps = (row: MachineSequencerRow): number[] =>
  readMachineRowSteps(row, props.definition.sequencer?.stepCount ?? 0, props.values)

const onStepPress = (row: MachineSequencerRow, stepIndex: number, currentState: number): void => {
  emit('change', machineStepKey(row.id, stepIndex), nextMachineStepState(row, currentState))
}

const describeStep = (row: MachineSequencerRow, stepIndex: number, state: number): string =>
  `${row.label} step ${stepIndex + 1}, ${state === 0 ? 'off' : (row.tokens[state - 1] ?? 'on')}`

const readControlValue = (controlId: string): number => {
  const control = props.definition.sections
    .flatMap((section) => section.controls)
    .find((candidate) => candidate.id === controlId)
  return props.values[controlId] ?? control?.defaultValue ?? 0
}

const describeValue = (control: MachineControl): string => {
  const option = control.options?.[Math.round(readValue(control))]
  return option ?? String(formatStrudelFlowKnobValue(readValue(control)))
}

const isSwitchOn = (machineSwitch: MachineSwitch): boolean => props.values[machineSwitch.id] === 1

const onSwitchPress = (machineSwitch: MachineSwitch): void => {
  emit('change', machineSwitch.id, isSwitchOn(machineSwitch) ? 0 : 1)
}

const displayCurve = computed(() => {
  const { display } = props.definition
  if (display === undefined) {
    return null
  }
  const points = getEnvelopePoints({
    attack: readControlValue(display.attackId),
    decay: readControlValue(display.decayId),
    sustain: readControlValue(display.sustainId),
    release: readControlValue(display.releaseId)
  }).map(
    ({ x, y }) =>
      `${DISPLAY_PADDING + x * (DISPLAY_WIDTH - DISPLAY_PADDING * 2)},${DISPLAY_HEIGHT - DISPLAY_PADDING - y * (DISPLAY_HEIGHT - DISPLAY_PADDING * 2)}`
  )
  return points.join(' ')
})
</script>

<template>
  <div :class="['strudel-flow-machine', `strudel-flow-machine--${definition.finish}`]">
    <p class="strudel-flow-machine__name">{{ definition.name }}</p>
    <section v-if="definition.sequencer" class="strudel-flow-machine__steps">
      <div v-for="row in definition.sequencer.rows" :key="row.id" class="strudel-flow-machine__row">
        <span class="strudel-flow-machine__label">{{ row.label }}</span>
        <button
          v-for="(state, stepIndex) in readRowSteps(row)"
          :key="stepIndex"
          type="button"
          :class="[
            'strudel-flow-machine__step',
            `strudel-flow-machine__step--${state}`,
            { 'strudel-flow-machine__step--group-start': stepIndex % STEPS_PER_GROUP === 0 }
          ]"
          :aria-pressed="state !== 0"
          :aria-label="describeStep(row, stepIndex, state)"
          @click="onStepPress(row, stepIndex, state)"
        />
      </div>
    </section>
    <svg
      v-if="displayCurve !== null"
      class="strudel-flow-machine__display"
      :viewBox="`0 0 ${DISPLAY_WIDTH} ${DISPLAY_HEIGHT}`"
      role="img"
      aria-label="Envelope shape"
    >
      <polyline :points="displayCurve" />
    </svg>
    <section
      v-for="section in definition.sections"
      :key="section.title"
      class="strudel-flow-machine__section"
    >
      <h4 v-if="definition.sections.length > 1" class="strudel-flow-machine__section-title">
        {{ section.title }}
      </h4>
      <div class="strudel-flow-machine__controls">
        <label
          v-for="control in section.controls"
          :key="control.id"
          class="strudel-flow-machine__control"
        >
          <span class="strudel-flow-machine__label">{{ control.label }}</span>
          <span class="strudel-flow-machine__dial">
            <span class="strudel-flow-machine__face" />
            <span class="strudel-flow-machine__pointer" :style="pointerStyle(control)" />
            <input
              class="strudel-flow-machine__input"
              type="range"
              min="0"
              max="1"
              :step="1 / KNOB_POSITION_STEPS"
              :value="readPosition(control)"
              :aria-label="control.label"
              :aria-valuetext="describeValue(control)"
              @input="onKnobInput(control, $event)"
            />
          </span>
          <span class="strudel-flow-machine__function">{{ control.functionName }}</span>
          <span class="strudel-flow-machine__value">{{ describeValue(control) }}</span>
        </label>
      </div>
    </section>
    <div v-if="definition.switches" class="strudel-flow-machine__switches">
      <button
        v-for="machineSwitch in definition.switches"
        :key="machineSwitch.id"
        type="button"
        :class="[
          'strudel-flow-machine__switch',
          { 'strudel-flow-machine__switch--on': isSwitchOn(machineSwitch) }
        ]"
        :aria-pressed="isSwitchOn(machineSwitch)"
        @click="onSwitchPress(machineSwitch)"
      >
        <span class="strudel-flow-machine__switch-lever" />
        <span class="strudel-flow-machine__label">{{ machineSwitch.label }}</span>
        <span class="strudel-flow-machine__function">{{ machineSwitch.functionName }}</span>
      </button>
    </div>
  </div>
</template>
