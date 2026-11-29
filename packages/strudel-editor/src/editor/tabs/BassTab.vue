<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { createBassMidi, listAudioInputs, midiToNoteName } from '@webgamekit/bass-midi'
import type { BassMidiHandle } from '@webgamekit/bass-midi'
import Button from '../../components/ui/button/Button.vue'
import Select from '../../components/ui/select/Select.vue'
import Slider from '../../components/ui/slider/Slider.vue'
import {
  BASS_GATE_DEFAULT_DB,
  BASS_GATE_MAX_DB,
  BASS_GATE_MIN_DB,
  BASS_INPUT_CHANNEL_OPTIONS,
  BASS_LOG_LIMIT
} from '../config'

const DEFAULT_DEVICE_VALUE = 'default'

const inputDevices = ref<MediaDeviceInfo[]>([])
const selectedDeviceId = ref(DEFAULT_DEVICE_VALUE)
const selectedChannel = ref(BASS_INPUT_CHANNEL_OPTIONS[0].value)
const gateDecibels = ref([BASS_GATE_DEFAULT_DB])
const listenStatus = ref<'idle' | 'starting' | 'listening' | 'error'>('idle')
const errorMessage = ref('')
const heardNote = ref('')
const logLines = ref<string[]>([])
const bassMidi = shallowRef<BassMidiHandle>()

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
        heardNote.value = midiToNoteName(note.midi)
      },
      onNoteOff: () => {
        heardNote.value = ''
      },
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
  heardNote.value = ''
  listenStatus.value = 'idle'
  await running?.stop()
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
  <section class="strudel-bass">
    <p class="strudel-bass__intro">
      Plug a bass into an audio interface and play: each note is detected live and logged as MIDI.
      Nothing is played back.
    </p>
    <div class="strudel-bass__controls">
      <Select
        v-model="selectedDeviceId"
        :options="deviceOptions"
        :disabled="listenStatus === 'listening'"
        aria-label="Audio input device"
      />
      <Select
        v-model="selectedChannel"
        :options="BASS_INPUT_CHANNEL_OPTIONS"
        :disabled="listenStatus === 'listening'"
        aria-label="Input channel"
      />
      <Button
        v-if="listenStatus !== 'listening'"
        variant="secondary"
        :disabled="listenStatus === 'starting'"
        @click="startListening"
      >
        Start listening
      </Button>
      <Button v-else variant="outline" @click="stopListening">Stop</Button>
    </div>
    <div class="strudel-bass__gate">
      <span class="strudel-bass__label">Gate {{ gateDecibels[0] }} dB</span>
      <Slider
        :model-value="gateDecibels"
        :min="BASS_GATE_MIN_DB"
        :max="BASS_GATE_MAX_DB"
        :step="1"
        label="Gate level in decibels"
        @update:model-value="onGateChange"
      />
    </div>
    <p v-if="errorMessage" class="strudel-bass__error" role="alert">{{ errorMessage }}</p>
    <output class="strudel-bass__heard" aria-live="polite">{{ heardNote || '-' }}</output>
    <ol
      v-if="logLines.length > 0"
      class="strudel-bass__log"
      aria-label="Detected notes, newest first"
    >
      <li v-for="(line, lineIndex) in logLines" :key="logLines.length - lineIndex">{{ line }}</li>
    </ol>
    <p v-else class="strudel-bass__intro">Each note you play is logged here, newest first.</p>
  </section>
</template>

<style scoped>
.strudel-bass {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
}

.strudel-bass__intro,
.strudel-bass__label {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-bass__controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
  align-items: center;
}

.strudel-bass__gate {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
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
