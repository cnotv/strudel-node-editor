<script setup lang="ts">
import { computed } from 'vue'
import '../../styles/machineFaceplate.scss'
import { getEnvelopePoints } from '../../envelopeShape'
import StrudelFlowNodeTitle from '../StrudelFlowNodeTitle.vue'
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
import { compileMachinePattern } from '../../machines/compileMachine'
import {
  listMachineExtraChoices,
  machineExtraKey,
  readMachineExtras
} from '../../machines/extraKnobs'
import { STRUDEL_FLOW_EXTRA_KNOBS } from '../../config'
import StrudelFlowAddKnob from './StrudelFlowAddKnob.vue'
import StrudelFlowMachineKnob from './StrudelFlowMachineKnob.vue'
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
  name: string
}>()

const emit = defineEmits<{
  change: [controlId: string, value: number]
  remove: [controlId: string]
  rename: [text: string]
}>()

const STEPS_PER_GROUP = 4
const STEP_GROUP_COLOURS = 4
const DISPLAY_WIDTH = 160
const DISPLAY_HEIGHT = 56
const DISPLAY_PADDING = 4

const extraKnobs = computed(() => readMachineExtras(props.values))
const extraChoices = computed(() => listMachineExtraChoices(props.values))

const onExtraPosition = (name: string, position: number): void => {
  const knob = STRUDEL_FLOW_EXTRA_KNOBS[name]
  if (knob !== undefined) {
    emit(
      'change',
      machineExtraKey(name),
      snapMachineValue(
        { ...knob, curve: 'linear' },
        machinePositionToValue({ ...knob, curve: 'linear' }, position)
      )
    )
  }
}

const readValue = (control: MachineControl): number =>
  props.values[control.id] ?? control.defaultValue

const readPosition = (control: MachineControl): number =>
  machineValueToPosition(control, readValue(control))

const onKnobPosition = (control: MachineControl, position: number): void => {
  emit('change', control.id, snapMachineValue(control, machinePositionToValue(control, position)))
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

// A machine that plays its own steps shows the code it writes, as the planned hardware does.
const codeDisplay = computed(() =>
  props.definition.sequencer === undefined
    ? null
    : compileMachinePattern(props.definition, props.values, '')
)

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
    <StrudelFlowNodeTitle
      :title="name"
      :is-renamable="true"
      tag="p"
      title-class="strudel-flow-machine__name"
      @rename="emit('rename', $event)"
    />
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
            `strudel-flow-machine__step--group-${Math.floor(stepIndex / STEPS_PER_GROUP) % STEP_GROUP_COLOURS}`,
            { 'strudel-flow-machine__step--group-start': stepIndex % STEPS_PER_GROUP === 0 }
          ]"
          :aria-pressed="state !== 0"
          :aria-label="describeStep(row, stepIndex, state)"
          @click="onStepPress(row, stepIndex, state)"
        />
      </div>
    </section>
    <section v-if="codeDisplay !== null" class="strudel-flow-machine__readout">
      <h4 class="strudel-flow-machine__section-title">Pattern display</h4>
      <pre class="strudel-flow-machine__code">{{ codeDisplay }}</pre>
    </section>
    <svg
      v-if="displayCurve !== null"
      class="strudel-flow-machine__display"
      :viewBox="`0 0 ${DISPLAY_WIDTH} ${DISPLAY_HEIGHT}`"
      preserveAspectRatio="none"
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
        <StrudelFlowMachineKnob
          v-for="control in section.controls"
          :key="control.id"
          :label="control.label"
          :function-name="control.functionName"
          :position="readPosition(control)"
          :default-position="machineValueToPosition(control, control.defaultValue)"
          :value-text="describeValue(control)"
          @update:position="onKnobPosition(control, $event)"
        />
      </div>
    </section>
    <section class="strudel-flow-machine__section strudel-flow-machine__section--extras">
      <h4 class="strudel-flow-machine__section-title">Extra knobs</h4>
      <div class="strudel-flow-machine__controls">
        <StrudelFlowMachineKnob
          v-for="extra in extraKnobs"
          :key="extra.name"
          removable
          :label="STRUDEL_FLOW_EXTRA_KNOBS[extra.name]?.label ?? extra.name"
          :function-name="extra.name"
          :position="
            machineValueToPosition(
              { ...STRUDEL_FLOW_EXTRA_KNOBS[extra.name], curve: 'linear' },
              extra.value
            )
          "
          :default-position="
            machineValueToPosition(
              { ...STRUDEL_FLOW_EXTRA_KNOBS[extra.name], curve: 'linear' },
              STRUDEL_FLOW_EXTRA_KNOBS[extra.name]?.defaultValue ?? 0
            )
          "
          :value-text="String(formatStrudelFlowKnobValue(extra.value))"
          @update:position="onExtraPosition(extra.name, $event)"
          @remove="emit('remove', machineExtraKey(extra.name))"
        />
        <StrudelFlowAddKnob
          :choices="extraChoices"
          @add="
            emit(
              'change',
              machineExtraKey($event),
              STRUDEL_FLOW_EXTRA_KNOBS[$event]?.defaultValue ?? 0
            )
          "
        />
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
