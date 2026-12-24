<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Info, LoaderCircle, Save } from 'lucide-vue-next'
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger
} from 'radix-vue'
import IconButton from '../../components/IconButton.vue'
import { Button } from '../../components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '../../components/ui/accordion'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import {
  EXPORT_DEFAULT_OPTIONS,
  EXPORT_FORMAT_OPTIONS,
  EXPORT_SAMPLE_RATE_OPTIONS
} from '../config'
import type { StrudelExportOptions, StrudelExportStatus, StrudelSaveTarget } from '../types'

const props = defineProps<{
  status: StrudelExportStatus
  errorMessage: string
  /** Cycles in one repetition of the code, once measured. */
  repetitionCycles: number | null
}>()

const emit = defineEmits<{
  export: [exportOptions: StrudelExportOptions]
  measureRepetition: []
  save: [name: string]
}>()

/** The open state lives outside, so the cycle count is only measured while it shows. */
const isAdvancedOpen = defineModel<boolean>('advancedOpen', { default: false })

const target = ref<StrudelSaveTarget>('local')
// One name for the exported file and for a saved pattern, so naming a piece happens once.
const name = ref(EXPORT_DEFAULT_OPTIONS.fileName)
const hasName = computed(() => name.value.trim().length > 0)
const startCycle = ref(EXPORT_DEFAULT_OPTIONS.startCycle)
// A length rather than an end cycle, so one play-through is simply 1 and can never be empty. It
// may be a fraction: a pattern sped up with `fast(2)` repeats twice inside one cycle.
const cycleCount = ref(EXPORT_DEFAULT_OPTIONS.endCycle - EXPORT_DEFAULT_OPTIONS.startCycle)
const sampleRate = ref(String(EXPORT_DEFAULT_OPTIONS.sampleRate))

const isRendering = computed(() => props.status === 'rendering')
const isAudioOrMidi = computed(
  () => target.value === 'wav' || target.value === 'mp3' || target.value === 'midi'
)
const actionLabel = computed(() => {
  if (target.value === 'local') return 'Save pattern'
  const option = EXPORT_FORMAT_OPTIONS.find(({ value }) => value === target.value)
  return `Export to ${option?.label}`
})
const hasValidRange = computed(
  () =>
    Number.isFinite(startCycle.value) &&
    Number.isFinite(cycleCount.value) &&
    startCycle.value >= 0 &&
    cycleCount.value > 0
)

const readCycle = (value: string | number): number => Math.floor(Number(value))
const readCycleLength = (value: string | number): number => Number(value)

// The count follows the measured song until someone types one or asks for a single repetition.
// A song is whole cycles, so a coin that repeats twice a cycle still exports one cycle.
const lengthChoice = ref<'song' | 'repetition' | 'typed'>('song')

watch(
  [() => props.repetitionCycles, lengthChoice],
  ([measuredCycles, choice]) => {
    if (measuredCycles === null) {
      // The code changed and is being measured again, so what was chosen for the old song is stale.
      lengthChoice.value = 'song'
    } else if (choice !== 'typed') {
      cycleCount.value = choice === 'song' ? Math.max(1, measuredCycles) : measuredCycles
    }
  },
  { immediate: true }
)

const followWholeSong = (): void => {
  lengthChoice.value = 'song'
  if (props.repetitionCycles !== null) {
    cycleCount.value = Math.max(1, props.repetitionCycles)
  }
}

const onCycleCountTyped = (value: string | number): void => {
  lengthChoice.value = 'typed'
  cycleCount.value = readCycleLength(value)
}

const onOneRepetition = (): void => {
  lengthChoice.value = 'repetition'
  emit('measureRepetition')
}

const onTargetChange = (nextTarget: string): void => {
  target.value =
    nextTarget === 'wav' ||
    nextTarget === 'mp3' ||
    nextTarget === 'midi' ||
    nextTarget === 'strudel'
      ? nextTarget
      : 'local'
  followWholeSong()
}

// The name that was last saved, so the button can say it worked; another name or format clears it.
const savedName = ref('')
watch([name, target], () => {
  savedName.value = ''
})

const isActionDisabled = computed(() =>
  target.value === 'local'
    ? !hasName.value
    : isRendering.value || (isAudioOrMidi.value && !hasValidRange.value)
)

const onSave = (): void => {
  if (isActionDisabled.value) {
    return
  }
  if (target.value === 'local') {
    emit('save', name.value)
    savedName.value = name.value.trim()
    return
  }
  emit('export', {
    format: target.value,
    fileName: name.value,
    startCycle: startCycle.value,
    endCycle: startCycle.value + cycleCount.value,
    sampleRate: Number(sampleRate.value)
  })
}
</script>

<template>
  <section class="strudel-export">
    <form class="strudel-export__save" @submit.prevent="onSave">
      <Input v-model="name" aria-label="Name" placeholder="Name" />
      <IconButton
        type="submit"
        variant="outline"
        :title="actionLabel"
        :aria-label="actionLabel"
        :disabled="isActionDisabled"
      >
        <LoaderCircle v-if="isRendering" class="strudel-export__spinner" aria-hidden="true" />
        <Save v-else aria-hidden="true" />
      </IconButton>
    </form>
    <p v-if="isRendering" class="strudel-export__status" role="status">
      <LoaderCircle class="strudel-export__spinner" aria-hidden="true" />
      Rendering...
    </p>
    <p v-else-if="savedName" class="strudel-export__status" role="status">
      Saved "{{ savedName }}" in this browser.
    </p>
    <p v-else-if="isAudioOrMidi && !hasValidRange" class="strudel-export__error" role="alert">
      Export at least one cycle, from cycle 0 or later.
    </p>
    <p v-else-if="status === 'error'" class="strudel-export__error" role="alert">
      {{ errorMessage }}
    </p>
    <p v-else-if="status === 'done'" class="strudel-export__status" role="status">
      The file was downloaded.
    </p>
    <Accordion
      :model-value="isAdvancedOpen ? 'advanced' : ''"
      @update:model-value="isAdvancedOpen = $event === 'advanced'"
    >
      <AccordionItem value="advanced">
        <AccordionTrigger>Advanced</AccordionTrigger>
        <AccordionContent>
          <div class="strudel-export__advanced">
            <div class="strudel-export__field">
              <div class="strudel-export__label-row">
                <span class="strudel-export__label">Format</span>
                <TooltipProvider :delay-duration="0">
                  <TooltipRoot>
                    <TooltipTrigger as-child>
                      <IconButton size="xs" title="" aria-label="About exporting">
                        <Info aria-hidden="true" />
                      </IconButton>
                    </TooltipTrigger>
                    <TooltipPortal>
                      <TooltipContent class="strudel-export__tooltip" :side-offset="4">
                        Local saves the pattern in this browser. WAV and MP3 are the sound as it
                        plays, rendered offline, MP3 smaller. MIDI is its notes: drum samples become
                        General MIDI drums, other samples and effects are left out. Strudel is the
                        code as a text file. Cycles fills in the length of the whole song until you
                        type a count; One repetition sets it to a single play of the pattern.
                        Playback stops while it renders.
                      </TooltipContent>
                    </TooltipPortal>
                  </TooltipRoot>
                </TooltipProvider>
              </div>
              <Select
                aria-label="Format"
                :model-value="target"
                :options="EXPORT_FORMAT_OPTIONS"
                @update:model-value="onTargetChange"
              />
            </div>
            <template v-if="isAudioOrMidi">
              <div class="strudel-export__row">
                <label class="strudel-export__field">
                  <span class="strudel-export__label">Start cycle</span>
                  <Input
                    type="number"
                    :min="0"
                    :model-value="startCycle"
                    @update:model-value="startCycle = readCycle($event)"
                  />
                </label>
                <label class="strudel-export__field">
                  <span class="strudel-export__label">Cycles</span>
                  <Input
                    type="number"
                    :step="0.25"
                    :model-value="cycleCount"
                    @update:model-value="onCycleCountTyped"
                  />
                </label>
              </div>
              <Button
                size="sm"
                variant="secondary"
                class="strudel-export__button"
                :disabled="isRendering"
                @click="onOneRepetition"
              >
                One repetition
              </Button>
              <p v-if="repetitionCycles !== null" class="strudel-export__status" role="status">
                One repetition lasts {{ repetitionCycles }}
                {{ repetitionCycles === 1 ? 'cycle' : 'cycles' }}.
              </p>
            </template>
            <div v-if="target === 'wav' || target === 'mp3'" class="strudel-export__field">
              <span class="strudel-export__label">Sample rate</span>
              <Select
                v-model="sampleRate"
                aria-label="Sample rate"
                :options="EXPORT_SAMPLE_RATE_OPTIONS"
              />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </section>
</template>

<style scoped>
.strudel-export,
.strudel-export__advanced {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.strudel-export {
  padding: var(--spacing-3) var(--spacing-4);
}

.strudel-export__status {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-export__save,
.strudel-export__label-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

.strudel-export__spinner {
  animation: strudel-export-spin 1s linear infinite;
}

.strudel-export__status .strudel-export__spinner {
  width: 1em;
  height: 1em;
}

@keyframes strudel-export-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .strudel-export__spinner {
    animation-duration: 3s;
  }
}

.strudel-export__field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
}

.strudel-export__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-3);
}

.strudel-export__label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-muted-foreground);
}

.strudel-export__button {
  align-self: flex-start;
  gap: var(--spacing-2);
}

.strudel-export__error {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-destructive);
}
</style>

<!-- The tooltip is portalled out of the component, past what a scoped style reaches. -->
<style>
.strudel-export__tooltip {
  z-index: 100;
  max-width: 16rem;
  padding: var(--spacing-2) var(--spacing-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  box-shadow: var(--shadow-lg);
  font-size: var(--font-size-sm);
}
</style>
