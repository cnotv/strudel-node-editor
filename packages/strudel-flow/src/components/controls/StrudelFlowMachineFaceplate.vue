<script setup lang="ts">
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
              :aria-valuetext="String(formatStrudelFlowKnobValue(readValue(control)))"
              @input="onKnobInput(control, $event)"
            />
          </span>
          <span class="strudel-flow-machine__function">{{ control.functionName }}</span>
          <span class="strudel-flow-machine__value">{{
            formatStrudelFlowKnobValue(readValue(control))
          }}</span>
        </label>
      </div>
    </section>
  </div>
</template>
