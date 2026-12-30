<script setup lang="ts">
import { useKnobGesture } from '../../knobGesture'

const KNOB_START_ANGLE = -135
const KNOB_ANGLE_RANGE = 270
const KNOB_POSITION_STEPS = 1000

const props = defineProps<{
  label: string
  position: number
  valueText: string
  functionName?: string
  small?: boolean
  removable?: boolean
  defaultPosition?: number
}>()

const emit = defineEmits<{
  'update:position': [position: number]
  remove: []
}>()

const pointerStyle = (): { transform: string } => ({
  transform: `rotate(${KNOB_START_ANGLE + props.position * KNOB_ANGLE_RANGE}deg)`
})

const { isDragging, listeners: gestureListeners } = useKnobGesture({
  readRange: () => ({ min: 0, max: 1, step: 1 / KNOB_POSITION_STEPS }),
  readValue: () => props.position,
  readDefaultValue: () => props.defaultPosition,
  applyValue: (position) => emit('update:position', position)
})

const onInput = (event: Event): void => {
  const rangeInput = event.target
  if (rangeInput instanceof HTMLInputElement) {
    emit('update:position', Number(rangeInput.value))
  }
}
</script>

<template>
  <label
    :class="['strudel-flow-machine__control', { 'strudel-flow-machine__control--small': small }]"
  >
    <span class="strudel-flow-machine__label">{{ label }}</span>
    <span class="strudel-flow-machine__dial">
      <span class="strudel-flow-machine__face" />
      <span class="strudel-flow-machine__pointer" :style="pointerStyle()" />
      <input
        class="strudel-flow-machine__input"
        type="range"
        min="0"
        max="1"
        :step="1 / KNOB_POSITION_STEPS"
        :value="position"
        :aria-label="label"
        :aria-valuetext="valueText"
        v-on="gestureListeners"
        @input="onInput"
      />
      <span v-if="isDragging" class="strudel-flow-knob-tooltip" aria-hidden="true">
        {{ valueText }}
      </span>
    </span>
    <button
      v-if="removable"
      type="button"
      class="strudel-flow-machine__remove nodrag"
      :aria-label="`Remove ${label} knob`"
      @click.prevent.stop="emit('remove')"
    >
      x
    </button>
    <span v-if="functionName" class="strudel-flow-machine__function">{{ functionName }}</span>
    <span class="strudel-flow-machine__value">{{ valueText }}</span>
  </label>
</template>
