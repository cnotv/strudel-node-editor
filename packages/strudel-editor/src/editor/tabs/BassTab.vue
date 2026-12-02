<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Gauge, Play, Square } from 'lucide-vue-next'
import {
  alignNotesToStart,
  buildStringModel,
  createBassMidi,
  formatBassNote,
  formatFretPosition,
  formatNoteLog,
  fretPositions,
  guessStringPosition,
  INSTRUMENTS,
  isInstrument,
  listAudioInputs,
  lowestStringPosition,
  stringCalibrationSteps,
  tuneString
} from '@webgamekit/bass-midi'
import type {
  BassMidiHandle,
  BassNoteEvent,
  FretPosition,
  Instrument,
  StringMeasurement
} from '@webgamekit/bass-midi'
import Button from '../../components/ui/button/Button.vue'
import { downloadFile } from '../../utils/downloadFile'
import { readStorage, writeStorage } from '../../utils/storage'
import IconButton from '../../components/IconButton.vue'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '../../components/ui/accordion'
import Checkbox from '../../components/ui/checkbox/Checkbox.vue'
import Select from '../../components/ui/select/Select.vue'
import Slider from '../../components/ui/slider/Slider.vue'
import {
  BASS_ALL_FRETS_STORAGE_KEY,
  BASS_CALIBRATION_LISTEN_MS,
  BASS_EXPORT_BEATS_PER_MINUTE,
  BASS_GATE_DEFAULT_DB,
  BASS_GATE_MAX_DB,
  BASS_GATE_MIN_DB,
  BASS_STRING_GUESS_DEFAULT_MS,
  BASS_STRING_GUESS_MAX_MS,
  BASS_STRING_GUESS_MIN_MS,
  BASS_STRING_GUESS_MS_STORAGE_KEY,
  BASS_IN_TUNE_CENTS,
  BASS_INPUT_CHANNEL_OPTIONS,
  BASS_INSTRUMENT_OPTIONS,
  BASS_INSTRUMENT_STORAGE_KEY,
  BASS_LOG_LIMIT,
  BASS_MONITOR_VOLUME_STORAGE_KEY,
  BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY,
  BASS_SHOW_LOG_STORAGE_KEY,
  BASS_SHOW_MIDI_STORAGE_KEY,
  BASS_SYNTH_VOLUME_STORAGE_KEY,
  BASS_TUNER_HOLD_READINGS,
  BASS_TUNER_METER_CENTS,
  BASS_TUNER_SMOOTHING_READINGS,
  BASS_VOLUME_MAX_PERCENT,
  BASS_VOLUME_UNITY_PERCENT,
  BASS_MONITOR_DEFAULT_PERCENT,
  BASS_SYNTH_DEFAULT_PERCENT,
  STRUDEL_TAB_INSTRUMENTS
} from '../config'
import BassFretboard from './BassFretboard.vue'
import type { StrudelBassTabUi, StrudelDemoInput } from '../types'
import { StrudelFlowSamplePicker } from '@webgamekit/strudel-flow'
import type { StrudelFlowSampleGroup } from '@webgamekit/strudel-flow'
import { createBassSynthPlayer } from '../bassSynthPlayer'
import { createDemoInput } from '../demoInput'
import {
  measurementsFrom,
  parseJson,
  readBassVolumePercent,
  toBassMonitorGain,
  toBassSynthLevel,
  readStringCalibration,
  validStringGuessMs
} from '../bassStringSetup'

const DEFAULT_DEVICE_VALUE = 'default'

const LOG_SECTION = 'log'
const CALIBRATION_NOTES_SECTION = 'calibration-notes'

// The log starts closed and the calibration notes open, until the user says otherwise.
const readOpenSections = (): string[] => [
  ...(readStorage(BASS_SHOW_LOG_STORAGE_KEY) === 'true' ? [LOG_SECTION] : []),
  ...(readStorage(BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY) === 'false'
    ? []
    : [CALIBRATION_NOTES_SECTION])
]

const readInstrument = (): Instrument => {
  const stored = readStorage(BASS_INSTRUMENT_STORAGE_KEY)
  return isInstrument(stored) ? stored : 'bass'
}

// A calibration file holds the delay it was measured with, since B depends a little on it.
const parseCalibrationFile = (text: string) => {
  const content = parseJson(text)
  const isObject = typeof content === 'object' && content !== null
  const named = isObject ? Reflect.get(content, 'instrument') : null
  return {
    // Files saved before there was a choice of instrument are all of a bass.
    instrument: isInstrument(named) ? named : 'bass',
    measurements: measurementsFrom(isObject ? Reflect.get(content, 'measurements') : null),
    stringGuessMs: validStringGuessMs(isObject ? Reflect.get(content, 'stringGuessMs') : null)
  }
}

const inputDevices = ref<MediaDeviceInfo[]>([])
const selectedDeviceId = ref(DEFAULT_DEVICE_VALUE)
const selectedChannel = ref(BASS_INPUT_CHANNEL_OPTIONS[0].value)
const gateDecibels = ref([BASS_GATE_DEFAULT_DB])
const stringGuessMs = ref([
  validStringGuessMs(Number(readStorage(BASS_STRING_GUESS_MS_STORAGE_KEY))) ??
    BASS_STRING_GUESS_DEFAULT_MS
])
const listenStatus = ref<'idle' | 'starting' | 'listening' | 'error'>('idle')
const errorMessage = ref('')
const heardMidi = ref<number | null>(null)
/** Null until the sounding note has been measured. */
const heardInharmonicity = ref<number | null>(null)
const showAllPositions = ref(readStorage(BASS_ALL_FRETS_STORAGE_KEY) === 'true')
const showMidi = ref(readStorage(BASS_SHOW_MIDI_STORAGE_KEY) === 'true')
const isTuning = ref(false)
const props = withDefaults(
  defineProps<{
    /** Components a host draws the controls with instead of the editor's own, such as its own UI kit's; see `StrudelBassTabUi` for what each receives. */
    ui?: StrudelBassTabUi
    /** What is plugged in; follows the host whenever it changes. Without it the player's last pick, else a bass. */
    instrument?: Instrument
    /** Shows the instrument dropdown; off when only the host chooses. */
    instrumentPicker?: boolean
    /** Plays synthetic notes of the instrument instead of an audio input, on the default calibration; Monitor plays them unboosted. */
    demo?: boolean
    /** Shows everything: the log, export, import, delay and the calibration collapsible. Without it the tab is compact, as a game's controls need it. */
    advanced?: boolean
    /** The Strudel sounds the synth can play the bass on, under their headings; without them only the current one is listed. */
    voiceGroups?: StrudelFlowSampleGroup[]
    /** Offers Monitor, the raw bass through the speakers. Off, it is neither shown nor heard. */
    monitor?: boolean
    /** Offers Synth, each note played on a Strudel sound. Off, it is neither shown nor heard. */
    synth?: boolean
    /** Shows the synth's instrument picker; off when the host chooses the sound itself. */
    soundPicker?: boolean
    /** The sound the synth plays, chosen by the host; the player's own pick is used without it. */
    synthSound?: string
    /** Starts listening as soon as the tab is shown, without waiting for Play. */
    autoStart?: boolean
    /** Monitor's volume in percent until the player moves it. */
    defaultMonitorPercent?: number
    /** Synth's volume in percent until the player moves it. */
    defaultSynthPercent?: number
  }>(),
  {
    monitor: true,
    synth: true,
    soundPicker: true,
    instrumentPicker: true,
    instrument: undefined,
    defaultMonitorPercent: BASS_MONITOR_DEFAULT_PERCENT,
    defaultSynthPercent: BASS_SYNTH_DEFAULT_PERCENT
  }
)

const emit = defineEmits<{
  /** The player picked an instrument from the dropdown. */
  'update:instrument': [instrument: Instrument]
}>()

const selectedInstrument = ref<Instrument>(props.instrument ?? readInstrument())
const settings = computed(() => STRUDEL_TAB_INSTRUMENTS[selectedInstrument.value])
const openStrings = computed(() => INSTRUMENTS[selectedInstrument.value].openStringMidi)
const calibrationSteps = computed(() => stringCalibrationSteps(selectedInstrument.value))
// The demo plays what the default calibration predicts, whatever the player has stored.
const readCalibration = (): StringMeasurement[] =>
  props.demo
    ? STRUDEL_TAB_INSTRUMENTS[selectedInstrument.value].defaultCalibration
    : readStringCalibration(selectedInstrument.value)
const stringCalibration = ref<StringMeasurement[]>(readCalibration())
const readSynthSound = (): string =>
  readStorage(settings.value.synthSoundStorageKey) ?? settings.value.defaultSynthSound
const pickedSynthSound = ref(readSynthSound())
const formatStep = (step: FretPosition): string =>
  formatFretPosition(step, selectedInstrument.value)
const openStringList = computed(() =>
  openStrings.value.map((_midi, stringIndex) => formatStep({ stringIndex, fret: 0 })).join(', ')
)

// The tab is compact unless asked for the advanced one. A compact tab cannot collapse its
// calibration, so it starts open whatever was left stored.
const ui = computed(() => ({
  Button: props.ui?.Button ?? Button,
  IconButton: props.ui?.IconButton ?? IconButton,
  Select: props.ui?.Select ?? Select,
  Slider: props.ui?.Slider ?? Slider,
  Checkbox: props.ui?.Checkbox ?? Checkbox,
  SoundPicker: props.ui?.SoundPicker ?? StrudelFlowSamplePicker
}))
const compact = computed(() => props.advanced !== true)
const monitorPercent = ref([
  readBassVolumePercent(BASS_MONITOR_VOLUME_STORAGE_KEY, props.defaultMonitorPercent)
])
const synthPercent = ref([
  readBassVolumePercent(BASS_SYNTH_VOLUME_STORAGE_KEY, props.defaultSynthPercent)
])
const synthSound = computed(() => props.synthSound ?? pickedSynthSound.value)
// A synth or monitor the host turned off is silent, whatever volume was left stored.
const synthVolume = computed(() => (props.synth ? toBassSynthLevel(synthPercent.value[0]) : 0))
// The demo is already at line level, so Monitor's boost for a quiet input would blast it.
const toMonitorGain = (percent: number): number =>
  props.demo ? percent / BASS_VOLUME_UNITY_PERCENT : toBassMonitorGain(percent)
const monitorVolume = computed(() => (props.monitor ? toMonitorGain(monitorPercent.value[0]) : 0))
const openSections = compact.value ? [CALIBRATION_NOTES_SECTION] : readOpenSections()
const calibratingStep = ref<FretPosition | null>(null)
const calibrationMessage = ref('')
const recentFrequencies = ref<number[]>([])
const recordedNotes = ref<BassNoteEvent[]>([])
const copyStatus = ref('')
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

const stringModel = computed(() =>
  buildStringModel(stringCalibration.value, selectedInstrument.value)
)

// Where the note is taken to be played: the calibrated guess, else the lowest string.
const playedPositionOf = (midiNote: number, inharmonicity: number): FretPosition | null =>
  stringModel.value
    ? (guessStringPosition(midiNote, inharmonicity, stringModel.value, selectedInstrument.value)
        ?.position ?? null)
    : lowestStringPosition(midiNote, selectedInstrument.value)

const positionsOf = (midiNote: number, inharmonicity: number): FretPosition[] => {
  if (showAllPositions.value) return fretPositions(midiNote, selectedInstrument.value)
  const position = playedPositionOf(midiNote, inharmonicity)
  return position ? [position] : []
}

const labelNote = (midiNote: number, inharmonicity: number): string =>
  formatBassNote(
    midiNote,
    positionsOf(midiNote, inharmonicity),
    showMidi.value,
    selectedInstrument.value
  )

// Once calibrated, a note shows only when its string has been guessed, so it never jumps.
const finalHeardMidi = computed(() =>
  stringModel.value && heardInharmonicity.value === null ? null : heardMidi.value
)

const markedPositions = computed<FretPosition[]>(() =>
  finalHeardMidi.value === null
    ? []
    : positionsOf(finalHeardMidi.value, heardInharmonicity.value ?? 0)
)

const heardPlayedPosition = computed(() =>
  finalHeardMidi.value === null
    ? null
    : playedPositionOf(finalHeardMidi.value, heardInharmonicity.value ?? 0)
)

const heardLabel = computed(() => {
  const midiNote = finalHeardMidi.value
  if (midiNote === null) return '-'
  const inharmonicity = heardInharmonicity.value ?? 0
  return labelNote(midiNote, inharmonicity)
})

const isSameStep = (first: FretPosition, second: FretPosition): boolean =>
  first.stringIndex === second.stringIndex && first.fret === second.fret

const stepMidi = (step: FretPosition): number => openStrings.value[step.stringIndex] + step.fret

const isCalibratingStep = (step: FretPosition): boolean =>
  calibratingStep.value !== null && isSameStep(calibratingStep.value, step)

const calibrationLabel = (step: FretPosition): string => {
  const measurement = stringCalibration.value.find((stored) => isSameStep(stored, step))
  const name = formatStep(step)
  return measurement ? `${name} ${measurement.inharmonicity.toExponential(1)}` : name
}

const calibrationStatus = computed(() => {
  const step = calibratingStep.value
  if (step) {
    const hint = calibrationMessage.value ? ` (${calibrationMessage.value})` : ''
    return `Pluck ${formatStep(step)} and let it ring${hint}`
  }
  if (calibrationMessage.value) return calibrationMessage.value
  return stringModel.value ? 'Calibrated' : 'Not calibrated: every open string is needed'
})

const labelLoggedNote = ({ midi, inharmonicity = 0 }: BassNoteEvent): string =>
  labelNote(midi, inharmonicity)

const logLines = computed(() =>
  recordedNotes.value
    .slice(-BASS_LOG_LIMIT)
    .toReversed()
    .map((note) => formatNoteLog(note, labelLoggedNote(note)))
)

const tuning = computed(() => {
  const readings = [...recentFrequencies.value].sort((first, second) => first - second)
  if (readings.length === 0) return null
  const stringTuning = tuneString(
    readings[Math.floor(readings.length / 2)],
    undefined,
    selectedInstrument.value
  )
  return {
    ...stringTuning,
    roundedCents: Math.round(stringTuning.cents),
    isInTune: Math.abs(stringTuning.cents) <= BASS_IN_TUNE_CENTS,
    needlePercent:
      50 +
      (Math.max(-BASS_TUNER_METER_CENTS, Math.min(BASS_TUNER_METER_CENTS, stringTuning.cents)) /
        BASS_TUNER_METER_CENTS) *
        50
  }
})

watch(showAllPositions, (showAll) => writeStorage(BASS_ALL_FRETS_STORAGE_KEY, String(showAll)))
watch(showMidi, (show) => writeStorage(BASS_SHOW_MIDI_STORAGE_KEY, String(show)))

const createCalibrationTimer = () => {
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    start: (onExpire: () => void) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        onExpire()
      }, BASS_CALIBRATION_LISTEN_MS)
    },
    clear: () => {
      clearTimeout(timer)
      timer = undefined
    },
    isRunning: () => timer !== undefined
  }
}

const calibrationTimer = createCalibrationTimer()

const stopCalibrating = (message = ''): void => {
  calibrationTimer.clear()
  calibratingStep.value = null
  calibrationMessage.value = message
}

// A note still ringing when the time is up is kept, so its note off can still be recorded.
const expireCalibration = (): void => {
  const step = calibratingStep.value
  if (!step || heardMidi.value === stepMidi(step)) return
  stopCalibrating(`No ${formatStep(step)} heard, try again`)
}

const saveCalibrationPluck = (step: FretPosition, inharmonicity: number): void => {
  stringCalibration.value = [
    ...stringCalibration.value.filter((stored) => !isSameStep(stored, step)),
    { ...step, inharmonicity }
  ]
  if (props.demo) return
  writeStorage(settings.value.calibrationStorageKey, JSON.stringify(stringCalibration.value))
}

const recordCalibrationPluck = (note: BassNoteEvent): void => {
  const step = calibratingStep.value
  if (!step || note.midi !== stepMidi(step)) return
  const inharmonicity = note.inharmonicity ?? 0
  if (inharmonicity > 0) {
    saveCalibrationPluck(step, inharmonicity)
    stopCalibrating(`${formatStep(step)} recorded`)
    return
  }
  const tooShort = 'too short to measure, let it ring longer'
  if (calibrationTimer.isRunning()) calibrationMessage.value = tooShort
  else stopCalibrating(`${formatStep(step)} ${tooShort}`)
}

const refreshDevices = async (): Promise<void> => {
  inputDevices.value = await listAudioInputs()
}

const createPitchTracker = (): ((frequency: number | null) => void) => {
  let silentReadings = 0
  return (frequency) => {
    if (frequency === null) {
      silentReadings += 1
      if (silentReadings >= BASS_TUNER_HOLD_READINGS) recentFrequencies.value = []
      return
    }
    silentReadings = 0
    recentFrequencies.value = [frequency, ...recentFrequencies.value].slice(
      0,
      BASS_TUNER_SMOOTHING_READINGS
    )
  }
}

const showError = (error: unknown): void => {
  errorMessage.value = error instanceof Error ? error.message : String(error)
}

const synthPlayer = createBassSynthPlayer({
  readSound: () => synthSound.value,
  readVolume: () => synthVolume.value,
  onError: showError
})

let demoInput: StrudelDemoInput | undefined

const startListening = async (): Promise<void> => {
  synthPlayer.prepare()
  listenStatus.value = 'starting'
  errorMessage.value = ''
  recordedNotes.value = []
  copyStatus.value = ''
  const instrument = selectedInstrument.value
  try {
    demoInput = props.demo ? createDemoInput(instrument) : undefined
    bassMidi.value = await createBassMidi({
      instrument,
      stream: demoInput?.stream,
      deviceId:
        selectedDeviceId.value === DEFAULT_DEVICE_VALUE ? undefined : selectedDeviceId.value,
      inputChannel: Number(selectedChannel.value),
      params: { gateDb: gateDecibels.value[0], stringGuessMs: stringGuessMs.value[0] },
      monitorVolume: monitorVolume.value,
      onNoteOn: (note) => {
        synthPlayer.noteOn(note.midi, note.velocity)
        heardMidi.value = note.midi
        heardInharmonicity.value = null
      },
      onInharmonicity: (event) => {
        if (event.midi === heardMidi.value) heardInharmonicity.value = event.inharmonicity
      },
      onNoteOff: (note) => {
        synthPlayer.noteOff()
        recordCalibrationPluck(note)
        recordedNotes.value = [...recordedNotes.value, note]
        heardMidi.value = null
      },
      onPitch: createPitchTracker()
    })
    listenStatus.value = 'listening'
    // The host may have changed instrument while the input was opening.
    if (instrument !== selectedInstrument.value) return restartListening()
    // Device names only appear once the page has microphone permission.
    await refreshDevices()
  } catch (error) {
    listenStatus.value = 'error'
    showError(error)
  }
}

const stopListening = async (): Promise<void> => {
  const running = bassMidi.value
  bassMidi.value = undefined
  synthPlayer.noteOff()
  heardMidi.value = null
  recentFrequencies.value = []
  isTuning.value = false
  stopCalibrating()
  listenStatus.value = 'idle'
  demoInput?.close()
  demoInput = undefined
  await running?.stop()
}

const restartListening = async (): Promise<void> => {
  await stopListening()
  await startListening()
}

// Calibration, synth sound and take belong to one instrument, and so does the running detector.
watch([selectedInstrument, () => props.demo], () => {
  stopCalibrating()
  stringCalibration.value = readCalibration()
  pickedSynthSound.value = readSynthSound()
  recordedNotes.value = []
  recentFrequencies.value = []
  synthPlayer.noteOff()
  heardMidi.value = null
  if (isListening.value) void restartListening()
})
watch(
  () => props.instrument,
  (instrument) => {
    if (instrument) selectedInstrument.value = instrument
  }
)

const onInstrumentChange = (value: string): void => {
  if (!isInstrument(value)) return
  selectedInstrument.value = value
  writeStorage(BASS_INSTRUMENT_STORAGE_KEY, value)
  emit('update:instrument', value)
}

const toggleListening = (): void => {
  void (isListening.value ? stopListening() : startListening())
}

const toggleTuning = (): void => {
  isTuning.value = !isTuning.value
  if (isTuning.value && !isListening.value) void startListening()
}

const toggleCalibratingStep = (step: FretPosition): void => {
  if (isCalibratingStep(step)) {
    stopCalibrating()
    return
  }
  calibratingStep.value = step
  calibrationMessage.value = ''
  calibrationTimer.start(expireCalibration)
  if (!isListening.value) void startListening()
}

const onSectionsChange = (sections: string | string[] | undefined): void => {
  const open = Array.isArray(sections) ? sections : []
  writeStorage(BASS_SHOW_LOG_STORAGE_KEY, String(open.includes(LOG_SECTION)))
  writeStorage(
    BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY,
    String(open.includes(CALIBRATION_NOTES_SECTION))
  )
}

const downloadMidi = async (): Promise<void> => {
  const [{ buildNotesMidi }, { downloadExportFile }] = await Promise.all([
    import('../patternMidi'),
    import('../strudelOfflineRender')
  ])
  const notes = alignNotesToStart(recordedNotes.value).map((note) => ({
    ...note,
    trackName: selectedInstrument.value
  }))
  downloadExportFile(
    buildNotesMidi(notes, BASS_EXPORT_BEATS_PER_MINUTE),
    settings.value.exportFileName,
    'midi'
  )
}

const copyJson = async (): Promise<void> => {
  try {
    await navigator.clipboard.writeText(
      JSON.stringify(alignNotesToStart(recordedNotes.value), null, 2)
    )
    copyStatus.value = 'Copied'
  } catch {
    copyStatus.value = 'Copy failed'
  }
}

const onGateChange = (value: number[]): void => {
  gateDecibels.value = value
  bassMidi.value?.setParams({ gateDb: value[0] })
}

const onStringGuessMsChange = (value: number[]): void => {
  stringGuessMs.value = value
  bassMidi.value?.setParams({ stringGuessMs: value[0] })
  writeStorage(BASS_STRING_GUESS_MS_STORAGE_KEY, String(value[0]))
}

const onMonitorChange = (value: number[]): void => {
  monitorPercent.value = value
  bassMidi.value?.setMonitorVolume(monitorVolume.value)
  writeStorage(BASS_MONITOR_VOLUME_STORAGE_KEY, String(value[0]))
}

const onSynthChange = (value: number[]): void => {
  synthPercent.value = value
  synthPlayer.prepare()
  writeStorage(BASS_SYNTH_VOLUME_STORAGE_KEY, String(value[0]))
}

const onSynthSoundChange = (soundName: string): void => {
  pickedSynthSound.value = soundName
  writeStorage(settings.value.synthSoundStorageKey, soundName)
}

const calibrationFileInput = ref<HTMLInputElement>()

const exportCalibration = (): void =>
  downloadFile(
    JSON.stringify(
      {
        instrument: selectedInstrument.value,
        stringGuessMs: stringGuessMs.value[0],
        measurements: stringCalibration.value
      },
      null,
      2
    ),
    settings.value.calibrationFileName,
    'application/json'
  )

const importCalibration = async (event: Event): Promise<void> => {
  const file = event.target instanceof HTMLInputElement ? event.target.files?.[0] : undefined
  if (!file) return
  const imported = parseCalibrationFile(await file.text())
  if (imported.measurements.length === 0) {
    stopCalibrating('No calibration in that file')
    return
  }
  if (imported.instrument !== selectedInstrument.value) {
    stopCalibrating(`That file calibrates a ${imported.instrument}`)
    return
  }
  stringCalibration.value = imported.measurements
  writeStorage(settings.value.calibrationStorageKey, JSON.stringify(imported.measurements))
  if (imported.stringGuessMs !== null) onStringGuessMsChange([imported.stringGuessMs])
  stopCalibrating('Calibration imported')
}

onMounted(() => {
  void refreshDevices()
  if (props.autoStart) void startListening()
})

onBeforeUnmount(() => {
  void stopListening()
})
</script>

<template>
  <Accordion
    class="strudel-bass"
    type="multiple"
    :default-value="openSections"
    @update:model-value="onSectionsChange"
  >
    <component
      :is="ui.Select"
      v-if="instrumentPicker"
      :model-value="selectedInstrument"
      :options="BASS_INSTRUMENT_OPTIONS"
      :disabled="listenStatus === 'starting'"
      aria-label="Instrument"
      @update:model-value="onInstrumentChange"
    />
    <p v-if="demo" class="strudel-bass__intro" role="note">
      Demo: press Play to hear synthetic {{ selectedInstrument }} notes instead of your input.
    </p>
    <div class="strudel-bass__gate">
      <component
        :is="ui.Slider"
        :model-value="gateDecibels"
        :min="BASS_GATE_MIN_DB"
        :max="BASS_GATE_MAX_DB"
        :step="1"
        label="Gate level in decibels"
        @update:model-value="onGateChange"
      />
      <span class="strudel-bass__label">Gate {{ gateDecibels[0] }} dB</span>
    </div>
    <div
      v-if="monitor"
      class="strudel-bass__output"
      :title="`Play the raw ${selectedInstrument} through the speakers`"
    >
      <component
        :is="ui.Slider"
        :model-value="monitorPercent"
        :min="0"
        :max="BASS_VOLUME_MAX_PERCENT"
        :step="1"
        label="Monitor volume in percent"
        @update:model-value="onMonitorChange"
      />
      <span class="strudel-bass__label">Monitor {{ monitorPercent[0] }}%</span>
    </div>
    <div
      v-if="synth"
      class="strudel-bass__output"
      title="Play each detected note on a Strudel sound"
    >
      <component
        :is="ui.Slider"
        :model-value="synthPercent"
        :min="0"
        :max="BASS_VOLUME_MAX_PERCENT"
        :step="1"
        label="Synth volume in percent"
        @update:model-value="onSynthChange"
      />
      <span class="strudel-bass__label">Synth {{ synthPercent[0] }}%</span>
      <component
        :is="ui.SoundPicker"
        v-if="soundPicker"
        label="Synth instrument"
        :model-value="synthSound"
        :groups="voiceGroups ?? []"
        @update:model-value="onSynthSoundChange"
      />
    </div>
    <p v-if="errorMessage" class="strudel-bass__error" role="alert">{{ errorMessage }}</p>
    <section v-if="isTuning" class="strudel-bass__tuner" aria-label="Tuner">
      <output class="strudel-bass__heard" aria-live="polite">
        <template v-if="tuning">
          {{ tuning.stringName }}
          {{
            tuning.isInTune
              ? 'in tune'
              : `${tuning.roundedCents > 0 ? '+' : ''}${tuning.roundedCents} cents`
          }}
        </template>
        <template v-else>Play an open string</template>
      </output>
      <div class="strudel-bass__meter" aria-hidden="true">
        <span
          v-if="tuning"
          class="strudel-bass__needle"
          :class="{ 'strudel-bass__needle--in-tune': tuning.isInTune }"
          :style="{ left: `${tuning.needlePercent}%` }"
        />
      </div>
    </section>
    <output v-else class="strudel-bass__heard" aria-live="polite">{{ heardLabel }}</output>
    <BassFretboard
      :instrument="selectedInstrument"
      :positions="markedPositions"
      :played-position="heardPlayedPosition"
    />
    <div v-if="!compact" class="strudel-bass__option">
      <component :is="ui.Checkbox" id="strudel-bass-all-positions" v-model="showAllPositions" />
      <label for="strudel-bass-all-positions" title="Mark every place the note can be played"
        >All frets</label
      >
      <component :is="ui.Checkbox" id="strudel-bass-show-midi" v-model="showMidi" />
      <label for="strudel-bass-show-midi" title="Show each note's MIDI number">MIDI</label>
    </div>
    <AccordionItem
      :value="CALIBRATION_NOTES_SECTION"
      :class="{ 'strudel-bass__section--plain': compact }"
    >
      <AccordionTrigger v-if="!compact">Calibration</AccordionTrigger>
      <AccordionContent>
        <div class="strudel-bass__calibration">
          <p
            v-if="!stringModel && !calibratingStep"
            class="strudel-bass__calibration-hint"
            role="note"
          >
            Calibrate before the first use: click {{ openStringList }} below one at a time and pluck
            that open string within {{ BASS_CALIBRATION_LISTEN_MS / 1000 }} seconds. The 12th frets
            make the guess closer. Until then every note shows on the lowest string.
          </p>
          <ul
            class="strudel-bass__calibration-notes"
            aria-label="String calibration: pluck one note to measure it, or mute it to leave it out"
          >
            <li
              v-for="step in calibrationSteps"
              :key="formatStep(step)"
              class="strudel-bass__calibration-note"
            >
              <component
                :is="ui.Button"
                size="sm"
                :variant="isCalibratingStep(step) ? 'default' : 'outline'"
                :aria-pressed="isCalibratingStep(step)"
                :title="
                  isCalibratingStep(step)
                    ? 'Stop calibrating'
                    : `Pluck ${formatStep(step)} within ${BASS_CALIBRATION_LISTEN_MS / 1000} seconds to measure it`
                "
                @click="toggleCalibratingStep(step)"
              >
                {{ calibrationLabel(step) }}
              </component>
            </li>
          </ul>
          <p
            v-if="!compact"
            class="strudel-bass__label strudel-bass__calibration-status"
            role="status"
          >
            {{ calibrationStatus }}
          </p>
          <div v-if="!compact" class="strudel-bass__calibration-files">
            <component
              :is="ui.Button"
              size="sm"
              variant="outline"
              :disabled="stringCalibration.length === 0"
              title="Save the calibration and its delay as a JSON file"
              @click="exportCalibration"
            >
              Export
            </component>
            <component
              :is="ui.Button"
              size="sm"
              variant="outline"
              title="Load a calibration saved with Export"
              @click="calibrationFileInput?.click()"
            >
              Import
            </component>
            <input
              ref="calibrationFileInput"
              type="file"
              accept="application/json,.json"
              hidden
              aria-label="Calibration file to import"
              @change="importCalibration"
            />
          </div>
          <div
            v-if="!compact"
            class="strudel-bass__delay"
            title="How long each note is listened to before its string is guessed: shorter shows it sooner, longer guesses more precisely"
          >
            <component
              :is="ui.Slider"
              :model-value="stringGuessMs"
              :min="BASS_STRING_GUESS_MIN_MS"
              :max="BASS_STRING_GUESS_MAX_MS"
              :step="5"
              label="String guess delay in milliseconds"
              @update:model-value="onStringGuessMsChange"
            />
            <span class="strudel-bass__label">Delay {{ stringGuessMs[0] }} ms</span>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
    <div
      class="strudel-bass__listen"
      :class="compact ? 'strudel-bass__listen--with-input' : 'strudel-bass__listen--first'"
    >
      <component
        :is="ui.IconButton"
        :title="isListening ? 'Stop listening' : 'Start listening'"
        :aria-label="isListening ? 'Stop listening' : 'Start listening'"
        :active="isListening"
        variant="outline"
        :disabled="listenStatus === 'starting'"
        @click="toggleListening"
      >
        <Square v-if="isListening" fill="currentColor" aria-hidden="true" />
        <Play v-else aria-hidden="true" />
      </component>
      <component
        :is="ui.IconButton"
        :title="isTuning ? 'Stop tuning' : `Tune the ${selectedInstrument}`"
        :aria-label="isTuning ? 'Stop tuning' : `Tune the ${selectedInstrument}`"
        :aria-pressed="isTuning"
        :active="isTuning"
        variant="outline"
        :disabled="listenStatus === 'starting'"
        @click="toggleTuning"
      >
        <Gauge aria-hidden="true" />
      </component>
      <component
        :is="ui.Select"
        v-if="compact"
        v-model="selectedDeviceId"
        :options="deviceOptions"
        :disabled="isListening"
        aria-label="Audio input device"
      />
    </div>
    <AccordionItem v-if="!compact" value="input">
      <AccordionTrigger>Input</AccordionTrigger>
      <AccordionContent>
        <div class="strudel-bass__input">
          <p class="strudel-bass__intro">
            Plug a bass into an audio interface and play: each note is detected live and logged as
            MIDI. Raise Monitor or Synth to hear it.
          </p>
          <component
            :is="ui.Select"
            v-model="selectedDeviceId"
            :options="deviceOptions"
            :disabled="isListening"
            aria-label="Audio input device"
          />
          <component
            :is="ui.Select"
            v-model="selectedChannel"
            :options="BASS_INPUT_CHANNEL_OPTIONS"
            :disabled="isListening"
            aria-label="Input channel"
          />
        </div>
      </AccordionContent>
    </AccordionItem>
    <AccordionItem v-if="!compact" :value="LOG_SECTION">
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
        <div class="strudel-bass__export">
          <component
            :is="ui.Button"
            size="sm"
            variant="outline"
            :disabled="recordedNotes.length === 0"
            @click="downloadMidi"
          >
            Download MIDI
          </component>
          <component
            :is="ui.Button"
            size="sm"
            variant="outline"
            :disabled="recordedNotes.length === 0"
            @click="copyJson"
          >
            Copy JSON
          </component>
          <span class="strudel-bass__label" role="status">{{ copyStatus }}</span>
        </div>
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
.strudel-bass__label,
.strudel-bass__option {
  margin: 0;
  font-family: var(--strudel-bass-label-font, inherit);
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-bass__label {
  white-space: nowrap;
}

.strudel-bass__gate,
.strudel-bass__listen,
.strudel-bass__output,
.strudel-bass__delay,
.strudel-bass__option,
.strudel-bass__calibration-note,
.strudel-bass__calibration-files,
.strudel-bass__export {
  display: flex;
  gap: var(--spacing-3);
  align-items: center;
}

.strudel-bass__option {
  gap: var(--spacing-2);
}

/* The input fills the row beside start and tune. */
.strudel-bass__listen--with-input > :last-child {
  flex: 1;
}

/* With every option shown, start and tune lead the tab rather than sit by the input. */
.strudel-bass__listen--first {
  order: -1;
}

/* Compact, nothing follows the calibration that its rule would separate. */
.strudel-bass .strudel-bass__section--plain {
  border-bottom-width: 0;
}

.strudel-bass__calibration {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.strudel-bass__calibration-notes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.strudel-bass__calibration-note,
.strudel-bass__calibration-files {
  gap: var(--spacing-1);
}

.strudel-bass__calibration-files {
  gap: var(--spacing-2);
}

.strudel-bass__option label:not(:last-child) {
  margin-right: var(--spacing-2);
}

.strudel-bass__calibration-hint {
  margin: 0;
  padding: var(--spacing-2) var(--spacing-3);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-foreground);
}

.strudel-bass__error {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-destructive);
}

.strudel-bass__heard {
  font-family: var(--strudel-bass-note-font, var(--font-mono));
  font-size: var(--font-size-xl);
  font-weight: 600;
  color: var(--color-foreground);
}

.strudel-bass__tuner {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.strudel-bass__meter {
  position: relative;
  height: var(--spacing-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: linear-gradient(
    to right,
    transparent calc(50% - var(--spacing-px)),
    var(--color-muted-foreground) calc(50% - var(--spacing-px)),
    var(--color-muted-foreground) calc(50% + var(--spacing-px)),
    transparent calc(50% + var(--spacing-px))
  );
}

.strudel-bass__needle {
  position: absolute;
  top: calc(var(--spacing-1) * -1);
  bottom: calc(var(--spacing-1) * -1);
  width: var(--spacing-1);
  border-radius: var(--radius-md);
  background: var(--color-destructive);
  transform: translateX(-50%);
}

.strudel-bass__needle--in-tune {
  background: var(--color-primary);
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
