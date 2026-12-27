<script setup lang="ts">
import { formatStrudelFlowKnobValue } from '../../nodePatterns'
import {
  machinePositionToValue,
  machineValueToPosition,
  snapMachineValue
} from '../../machines/machineCurve'
import type { MachineControl, MachineDefinition, MachineValues } from '../../machines/types'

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
</script>

<template>
  <div :class="['strudel-flow-machine', `strudel-flow-machine--${definition.finish}`]">
    <p class="strudel-flow-machine__name">{{ definition.name }}</p>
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
