<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  StrudelFlowMachineFaceplate,
  addDraftKnob,
  draftToMachine,
  findDraftProblems,
  removeDraftKnob,
  updateDraftKnob
} from '@webgamekit/strudel-flow'
import type { MachineDraft, MachineDraftKnob, MachineFinish } from '@webgamekit/strudel-flow'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import {
  STRUDEL_API_ENTRIES,
  createStrudelApiFunctionData,
  matchesStrudelApiSearch
} from '../strudelApiCatalog'
import type { StrudelApiEntry } from '../types'
import SetsDialog from './SetsDialog.vue'

const props = defineProps<{
  initialDraft: MachineDraft
  /** What went wrong the last time the host tried to save, such as a name already in use. */
  saveErrors: string[]
}>()

const emit = defineEmits<{
  save: [draft: MachineDraft]
  cancel: []
}>()

const FINISHES: { id: MachineFinish; label: string }[] = [
  { id: 'cream', label: 'Cream' },
  { id: 'metal', label: 'Metal' },
  { id: 'teal', label: 'Teal' }
]
const MAX_FUNCTION_CHOICES = 12
const PREVIEW_MACHINE_ID = 'preview'
const SMALL_RANGE = 10
const SMALL_RANGE_STEP = 0.01

const draft = ref<MachineDraft>({ ...props.initialDraft })
const functionSearch = ref('')

const hasNumberParameter = (entry: StrudelApiEntry): boolean =>
  entry.params.some((parameter) => parameter.type.toLowerCase().includes('number'))

const functionChoices = computed(() =>
  STRUDEL_API_ENTRIES.filter(
    (entry) =>
      hasNumberParameter(entry) &&
      !draft.value.knobs.some((knob) => knob.functionName === entry.name) &&
      matchesStrudelApiSearch(entry, functionSearch.value)
  ).slice(0, MAX_FUNCTION_CHOICES)
)

const problems = computed(() => findDraftProblems(draft.value))
const previewMachine = computed(() => draftToMachine(draft.value, PREVIEW_MACHINE_ID))
const previewValues = computed(() =>
  Object.fromEntries(
    previewMachine.value.sections
      .flatMap((section) => section.controls)
      .map((control) => [control.id, control.defaultValue])
  )
)
const previewCode = computed(() =>
  previewMachine.value.sections
    .flatMap((section) => section.controls)
    .map((control) => `.${control.functionName}(${control.defaultValue})`)
    .join('')
)

// The catalogue gives whole steps to numbers that are really fractions, so a small range is
// stepped in hundredths.
const readKnobStep = (min: number, max: number, documentedStep: number): number =>
  max - min <= SMALL_RANGE ? SMALL_RANGE_STEP : documentedStep

const addFunction = (entry: StrudelApiEntry): void => {
  const [firstParameter] = createStrudelApiFunctionData(entry).parameters
  draft.value = addDraftKnob(
    draft.value,
    entry.name,
    firstParameter?.kind === 'number'
      ? {
          min: firstParameter.min,
          max: firstParameter.max,
          step: readKnobStep(firstParameter.min, firstParameter.max, firstParameter.step),
          defaultValue: firstParameter.value
        }
      : {}
  )
}

const changeKnob = (knobIndex: number, changes: Partial<MachineDraftKnob>): void => {
  draft.value = updateDraftKnob(draft.value, knobIndex, changes)
}

const changeKnobNumber = (
  knobIndex: number,
  field: 'min' | 'max' | 'defaultValue',
  text: string | number
): void => {
  const value = Number(text)
  if (Number.isFinite(value)) {
    changeKnob(knobIndex, { [field]: value })
  }
}

const setName = (name: string | number): void => {
  draft.value = { ...draft.value, name: String(name) }
}

const setFunctionSearch = (query: string | number): void => {
  functionSearch.value = String(query)
}

const save = (): void => {
  if (problems.value.length === 0) {
    emit('save', draft.value)
  }
}

const readCurve = (event: Event): 'linear' | 'log' =>
  (event.target as HTMLSelectElement).value === 'log' ? 'log' : 'linear'
</script>

<template>
  <SetsDialog
    :title="initialDraft.editingId === null ? 'New machine' : 'Edit machine'"
    wide
    @close="emit('cancel')"
  >
    <div class="machine-builder">
      <div class="machine-builder__preview">
        <StrudelFlowMachineFaceplate
          v-if="draft.knobs.length > 0"
          :definition="previewMachine"
          :values="previewValues"
        />
        <p v-else class="machine-builder__hint">Add a function to see the faceplate.</p>
        <code class="machine-builder__code">{{ previewCode }}</code>
      </div>
      <form class="machine-builder__form" @submit.prevent="save">
        <div class="machine-builder__header">
          <label class="machine-builder__field">
            <span class="machine-builder__label">Name</span>
            <Input
              :model-value="draft.name"
              placeholder="My lead"
              aria-label="Machine name"
              @update:model-value="setName"
            />
          </label>
          <fieldset class="machine-builder__finishes">
            <legend class="machine-builder__label">Finish</legend>
            <label
              v-for="finish in FINISHES"
              :key="finish.id"
              :class="[
                'machine-builder__finish',
                `machine-builder__finish--${finish.id}`,
                { 'machine-builder__finish--selected': draft.finish === finish.id }
              ]"
            >
              <input
                v-model="draft.finish"
                type="radio"
                name="machine-finish"
                class="machine-builder__finish-input"
                :value="finish.id"
              />
              {{ finish.label }}
            </label>
          </fieldset>
        </div>
        <p class="machine-builder__label">Knobs</p>
        <ul class="machine-builder__knobs">
          <li
            v-for="(knob, knobIndex) in draft.knobs"
            :key="knob.functionName"
            class="machine-builder__knob"
          >
            <code class="machine-builder__function">{{ knob.functionName }}</code>
            <Input
              :model-value="knob.label"
              :aria-label="`${knob.functionName} label`"
              @update:model-value="changeKnob(knobIndex, { label: String($event) })"
            />
            <Input
              type="number"
              :model-value="knob.min"
              :aria-label="`${knob.functionName} minimum`"
              @update:model-value="changeKnobNumber(knobIndex, 'min', $event)"
            />
            <Input
              type="number"
              :model-value="knob.max"
              :aria-label="`${knob.functionName} maximum`"
              @update:model-value="changeKnobNumber(knobIndex, 'max', $event)"
            />
            <Input
              type="number"
              :model-value="knob.defaultValue"
              :aria-label="`${knob.functionName} default`"
              @update:model-value="changeKnobNumber(knobIndex, 'defaultValue', $event)"
            />
            <select
              class="machine-builder__curve"
              :value="knob.curve"
              :aria-label="`${knob.functionName} curve`"
              @change="changeKnob(knobIndex, { curve: readCurve($event) })"
            >
              <option value="linear">Linear</option>
              <option value="log">Log</option>
            </select>
            <button
              type="button"
              class="machine-builder__remove"
              :aria-label="`Remove ${knob.functionName}`"
              @click="draft = removeDraftKnob(draft, knobIndex)"
            >
              Remove
            </button>
          </li>
        </ul>
        <p class="machine-builder__label">Add a function</p>
        <Input
          :model-value="functionSearch"
          placeholder="Search functions, for example crush"
          aria-label="Search functions"
          @update:model-value="setFunctionSearch"
        />
        <ul class="machine-builder__choices">
          <li v-for="entry in functionChoices" :key="entry.name">
            <button
              type="button"
              class="machine-builder__choice"
              :aria-label="`Add ${entry.name}`"
              @click="addFunction(entry)"
            >
              {{ entry.name }}
            </button>
          </li>
        </ul>
        <ul v-if="draft.name.length > 0 && problems.length > 0" class="machine-builder__problems">
          <li v-for="problem in problems" :key="problem">{{ problem }}</li>
        </ul>
        <ul v-if="saveErrors.length > 0" class="machine-builder__problems" role="alert">
          <li v-for="error in saveErrors" :key="error">{{ error }}</li>
        </ul>
        <div class="machine-builder__actions">
          <Button type="submit" :disabled="problems.length > 0">Save set</Button>
          <Button type="button" variant="outline" @click="emit('cancel')">Cancel</Button>
        </div>
      </form>
    </div>
  </SetsDialog>
</template>

<style scoped>
.machine-builder {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
  gap: var(--spacing-5);
  align-items: start;
}

@media (width <= 56rem) {
  .machine-builder {
    grid-template-columns: minmax(0, 1fr);
  }
}

.machine-builder__preview {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.machine-builder__code,
.machine-builder__hint {
  margin: 0;
  font-size: var(--font-size-xs);
  overflow-wrap: anywhere;
}

.machine-builder__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.machine-builder__header {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-4);
}

.machine-builder__field {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--spacing-1);
}

.machine-builder__label {
  margin: 0;
  padding: 0;
  font-size: var(--font-size-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.machine-builder__finishes {
  display: flex;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  border: 0;
}

.machine-builder__finishes legend {
  float: left;
  width: 100%;
  margin-bottom: var(--spacing-1);
}

.machine-builder__finish {
  position: relative;
  padding: var(--spacing-2) var(--spacing-4);
  border: 1px solid oklch(0% 0 0deg / 25%);
  border-radius: 0.375rem;
  font-size: var(--font-size-xs);
  font-weight: 700;
  cursor: pointer;
}

.machine-builder__finish--cream {
  background: oklch(91% 0.025 90deg);
  color: oklch(24% 0.01 280deg);
}

.machine-builder__finish--metal {
  background: oklch(82% 0.008 250deg);
  color: oklch(24% 0.01 280deg);
}

.machine-builder__finish--teal {
  background: oklch(36% 0.025 180deg);
  color: oklch(96% 0.01 90deg);
}

.machine-builder__finish--selected {
  outline: 3px solid oklch(48% 0.1 300deg);
}

.machine-builder__finish-input {
  position: absolute;
  opacity: 0;
  inset: 0;
}

.machine-builder__knobs,
.machine-builder__choices,
.machine-builder__problems {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.machine-builder__choices {
  flex-direction: row;
  flex-wrap: wrap;
}

.machine-builder__knob {
  display: grid;
  grid-template-columns: 5rem 1fr 5.5rem 5.5rem 5.5rem 5rem auto;
  gap: var(--spacing-2);
  align-items: center;
  padding: var(--spacing-2);
  border-radius: 0.5rem;
  background: oklch(88% 0.006 250deg);
}

.machine-builder__function {
  color: oklch(48% 0.1 300deg);
  font-weight: 700;
}

.machine-builder__curve {
  padding: var(--spacing-1);
  border: 1px solid oklch(0% 0 0deg / 25%);
  border-radius: 0.25rem;
}

.machine-builder__remove {
  border: 0;
  background: transparent;
  color: oklch(45% 0.15 25deg);
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.machine-builder__choice {
  padding: var(--spacing-2) var(--spacing-3);
  border: 1px solid oklch(0% 0 0deg / 25%);
  border-radius: 0.5rem;
  background: oklch(91% 0.025 90deg);
  color: oklch(48% 0.1 300deg);
  font-weight: 700;
  cursor: pointer;
}

.machine-builder__problems {
  color: oklch(45% 0.15 25deg);
  font-size: var(--font-size-sm);
}

.machine-builder__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-3);
}
</style>
