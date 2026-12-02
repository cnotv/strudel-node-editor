<script setup lang="ts">
import { StrudelBassTab } from '@webgamekit/strudel-editor'
import type { StrudelBassTabUi } from '@webgamekit/strudel-editor'
import ExampleButton from './ExampleButton.vue'
import ExampleCheckbox from './ExampleCheckbox.vue'
import ExampleIconButton from './ExampleIconButton.vue'
import ExampleSelect from './ExampleSelect.vue'
import ExampleSlider from './ExampleSlider.vue'
import ExampleSoundPicker from './ExampleSoundPicker.vue'

defineProps<{ advanced?: boolean }>()

// Anything left out keeps the editor's own component.
const ui: StrudelBassTabUi = {
  Button: ExampleButton,
  IconButton: ExampleIconButton,
  Select: ExampleSelect,
  Slider: ExampleSlider,
  Checkbox: ExampleCheckbox,
  SoundPicker: ExampleSoundPicker
}
</script>

<template>
  <StrudelBassTab :ui="ui" :advanced="advanced" />
</template>
