<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { Play, Square } from 'lucide-vue-next'
import { createBassMidi, listAudioInputs, midiToNoteName } from '@webgamekit/bass-midi'
import type { BassMidiHandle } from '@webgamekit/bass-midi'
import IconButton from '../../components/IconButton.vue'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '../../components/ui/accordion'
import Select from '../../components/ui/select/Select.vue'
import Slider from '../../components/ui/slider/Slider.vue'
import {
  BASS_GATE_DEFAULT_DB,
  BASS_GATE_MAX_DB,
  BASS_GATE_MIN_DB,
  BASS_INPUT_CHANNEL_OPTIONS,
  BASS_LOG_LIMIT,
  BASS_RECENT_NOTE_LIMIT
} from '../config'
import BassFretboard from './BassFretboard.vue'

const DEFAULT_DEVICE_VALUE = 'default'

const inputDevices = ref<MediaDeviceInfo[]>([])
const selectedDeviceId = ref(DEFAULT_DEVICE_VALUE)
const selectedChannel = ref(BASS_INPUT_CHANNEL_OPTIONS[0].value)
const gateDecibels = ref([BASS_GATE_DEFAULT_DB])
const listenStatus = ref<'idle' | 'starting' | 'listening' | 'error'>('idle')
const errorMessage = ref('')
const heardMidi = ref<number | null>(null)
const recentMidis = ref<number[]>([])
const logLines = ref<string[]>([])
const bassMidi = shallowRef<BassMidiHandle>()

const isListening = computed(() => listenStatus.value === 'listening')

const deviceOptions = computed(() => [
  { value: DEFAULT_DEVICE_VALUE, label: 'Default input' },
  ...inputDevices.value
    .filter((device) => device.deviceId && device.deviceId !== DEFAULT_DEVICE_VALUE)
    .map((device, deviceIndex) => ({
      value: device.deviceId,
      label: device.label || `Input device ${deviceIndex + 1}`
    }))
])

const refreshDevices = async (): Promise<void> => {
  inputDevices.value = await listAudioInputs()
}

const appendLogLine = (line: string): void => {
  logLines.value = [line, ...logLines.value].slice(0, BASS_LOG_LIMIT)
}

const finishNote = (midiNote: number): void => {
  heardMidi.value = null
  recentMidis.value = [midiNote, ...recentMidis.value].slice(0, BASS_RECENT_NOTE_LIMIT)
}

const startListening = async (): Promise<void> => {
  listenStatus.value = 'starting'
  errorMessage.value = ''
  try {
    bassMidi.value = await createBassMidi({
      deviceId:
        selectedDeviceId.value === DEFAULT_DEVICE_VALUE ? undefined : selectedDeviceId.value,
      inputChannel: Number(selectedChannel.value),
      params: { gateDb: gateDecibels.value[0] },
      onNoteOn: (note) => {
        heardMidi.value = note.midi
      },
      onNoteOff: (note) => finishNote(note.midi),
      onLog: appendLogLine
    })
    listenStatus.value = 'listening'
    // Device names only appear once the page has microphone permission.
    await refreshDevices()
  } catch (error) {
    listenStatus.value = 'error'
    errorMessage.value = error instanceof Error ? error.message : String(error)
  }
}

const stopListening = async (): Promise<void> => {
  const running = bassMidi.value
  bassMidi.value = undefined
  heardMidi.value = null
  listenStatus.value = 'idle'
  await running?.stop()
}

const toggleListening = (): void => {
  void (isListening.value ? stopListening() : startListening())
}

const onGateChange = (value: number[]): void => {
  gateDecibels.value = value
  bassMidi.value?.setParams({ gateDb: value[0] })
}

onMounted(() => {
  void refreshDevices()
})

onBeforeUnmount(() => {
  void stopListening()
})
</script>

<template>
  <Accordion class="strudel-bass" type="multiple" :default-value="['input', 'log']">
    <AccordionItem value="input">
      <AccordionTrigger>Input</AccordionTrigger>
      <AccordionContent>
        <div class="strudel-bass__input">
          <p class="strudel-bass__intro">
            Plug a bass into an audio interface and play: each note is detected live and logged as
            MIDI. Nothing is played back.
          </p>
          <Select
            v-model="selectedDeviceId"
            :options="deviceOptions"
            :disabled="isListening"
            aria-label="Audio input device"
          />
          <Select
            v-model="selectedChannel"
            :options="BASS_INPUT_CHANNEL_OPTIONS"
            :disabled="isListening"
            aria-label="Input channel"
          />
        </div>
      </AccordionContent>
    </AccordionItem>
    <div class="strudel-bass__gate">
      <IconButton
        :title="isListening ? 'Stop listening' : 'Start listening'"
        :aria-label="isListening ? 'Stop listening' : 'Start listening'"
        :active="isListening"
        variant="outline"
        :disabled="listenStatus === 'starting'"
        @click="toggleListening"
      >
        <Square v-if="isListening" aria-hidden="true" />
        <Play v-else aria-hidden="true" />
      </IconButton>
      <Slider
        :model-value="gateDecibels"
        :min="BASS_GATE_MIN_DB"
        :max="BASS_GATE_MAX_DB"
        :step="1"
        label="Gate level in decibels"
        @update:model-value="onGateChange"
      />
      <span class="strudel-bass__label">Gate {{ gateDecibels[0] }} dB</span>
    </div>
    <p v-if="errorMessage" class="strudel-bass__error" role="alert">{{ errorMessage }}</p>
    <output class="strudel-bass__heard" aria-live="polite">
      {{ heardMidi === null ? '-' : midiToNoteName(heardMidi) }}
    </output>
    <BassFretboard :heard-midi="heardMidi" :recent-midis="recentMidis" />
    <AccordionItem value="log">
      <AccordionTrigger>Note log</AccordionTrigger>
      <AccordionContent>
        <ol
          v-if="logLines.length > 0"
          class="strudel-bass__log"
          aria-label="Detected notes, newest first"
        >
          <li v-for="(line, lineIndex) in logLines" :key="logLines.length - lineIndex">
            {{ line }}
          </li>
        </ol>
        <p v-else class="strudel-bass__intro">Each note you play is logged here, newest first.</p>
      </AccordionContent>
    </AccordionItem>
  </Accordion>
</template>

<style scoped>
.strudel-bass {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  box-sizing: border-box;
  padding: var(--spacing-4);
}

.strudel-bass__input {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.strudel-bass__intro,
.strudel-bass__label {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-bass__label {
  white-space: nowrap;
}

.strudel-bass__gate {
  display: flex;
  gap: var(--spacing-3);
  align-items: center;
}

.strudel-bass__error {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-destructive);
}

.strudel-bass__heard {
  font-family: var(--font-mono);
  font-size: var(--font-size-xl);
  font-weight: 600;
  color: var(--color-foreground);
}

.strudel-bass__log {
  margin: 0;
  padding: var(--spacing-3);
  max-height: calc(var(--spacing-20) * 4);
  overflow: auto;
  list-style: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  color: var(--color-foreground);
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  white-space: pre;
}
</style>
