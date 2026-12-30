<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  BUILT_IN_MACHINES,
  createBlankMachineDraft,
  createStrudelFlowMachineData,
  draftFromMachine,
  findMachineOrNull
} from '@webgamekit/strudel-flow'
import type {
  MachineDefinition,
  MachineDraft,
  StrudelFlowNodeData,
  StrudelFlowNodeKind,
  StrudelFlowRack
} from '@webgamekit/strudel-flow'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import MachineBuilderDialog from '../sets/MachineBuilderDialog.vue'
import { downloadTextFile, readTextFile } from '../sets/setFiles'
import { useToasts } from '../useToasts'
import { userSets } from '../sets/userSets'

const emit = defineEmits<{
  addNode: [kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData]
  addRack: [rack: StrudelFlowRack]
}>()

const searchQuery = ref('')
const builderDraft = ref<MachineDraft | null>(null)
const builderErrors = ref<string[]>([])
const { showToast } = useToasts()
const importStatus = ref<{ ok: boolean; message: string } | null>(null)
const importInput = ref<HTMLInputElement | null>(null)

const matches = (text: string): boolean =>
  text.toLowerCase().includes(searchQuery.value.trim().toLowerCase())

const matchingMachines = computed(() =>
  BUILT_IN_MACHINES.filter((machine) =>
    matches(`${machine.name} ${machine.description} ${machine.category}`)
  )
)
const matchingUserMachines = computed(() =>
  userSets.machines.value.filter((machine) => matches(`${machine.name} ${machine.description}`))
)
const matchingRacks = computed(() => userSets.racks.value.filter((rack) => matches(rack.name)))
const hasUserSets = computed(
  () => matchingUserMachines.value.length + matchingRacks.value.length > 0
)

const setSearchQuery = (query: string | number): void => {
  searchQuery.value = String(query)
}

const addMachine = (machineId: string): void => {
  emit('addNode', 'machine', createStrudelFlowMachineData(machineId))
}

const describeNode = (node: StrudelFlowRack['nodes'][number]): string =>
  node.data.kind === 'machine'
    ? (findMachineOrNull(node.data.machineId)?.name ?? node.data.machineId)
    : node.data.kind

const describeRack = (rack: StrudelFlowRack): string =>
  `Rack. ${rack.nodes.length} nodes with cables: ${rack.nodes.map(describeNode).join(', ')}.`

const openBuilder = (machine?: MachineDefinition): void => {
  builderErrors.value = []
  builderDraft.value = machine === undefined ? createBlankMachineDraft() : draftFromMachine(machine)
}

const closeBuilder = (): void => {
  builderDraft.value = null
}

const saveBuilder = (draft: MachineDraft): void => {
  const result = userSets.saveMachine(draft)
  if (result.ok) {
    closeBuilder()
  } else {
    builderErrors.value = result.errors
  }
}

const exportMachine = (machineId: string): void => {
  downloadTextFile(`${machineId}.strudel-set.json`, userSets.exportSets([machineId], []))
}

const exportRack = (rackId: string): void => {
  downloadTextFile(`${rackId}.strudel-set.json`, userSets.exportSets([], [rackId]))
}

const pickImportFile = (): void => {
  importInput.value?.click()
}

const importFile = async (event: Event): Promise<void> => {
  const input = event.target instanceof HTMLInputElement ? event.target : null
  const file = input?.files?.[0]
  if (input === null || file === undefined) {
    return
  }
  const result = userSets.importSets(await readTextFile(file))
  importStatus.value = result.ok
    ? {
        ok: true,
        message: `Imported ${result.machineCount} machine${result.machineCount === 1 ? '' : 's'} and ${result.rackCount} rack${result.rackCount === 1 ? '' : 's'}.`
      }
    : { ok: false, message: result.error }
  if (result.ok) {
    showToast({ message: importStatus.value?.message ?? 'Set imported' })
  }
  input.value = ''
}
</script>

<template>
  <div class="sets-tab">
    <Input
      :model-value="searchQuery"
      placeholder="Search machines and racks"
      aria-label="Search machines"
      @update:model-value="setSearchQuery"
    />
    <div class="sets-tab__actions">
      <Button size="sm" @click="openBuilder()">New machine</Button>
      <Button size="sm" variant="outline" @click="pickImportFile">Import set</Button>
      <input
        ref="importInput"
        type="file"
        accept="application/json,.json"
        class="sets-tab__file"
        aria-label="Import set file"
        @change="importFile"
      />
    </div>
    <p
      v-if="importStatus !== null"
      :class="['sets-tab__status', { 'sets-tab__status--error': !importStatus.ok }]"
      :role="importStatus.ok ? 'status' : 'alert'"
    >
      {{ importStatus.message }}
    </p>
    <template v-if="hasUserSets">
      <h4 class="sets-tab__group-title">My sets</h4>
      <ul class="sets-tab__list">
        <li
          v-for="machine in matchingUserMachines"
          :key="machine.id"
          :class="[
            'sets-tab__machine',
            'sets-tab__machine--stacked',
            `sets-tab__machine--${machine.finish}`
          ]"
        >
          <div class="sets-tab__machine-text">
            <p class="sets-tab__machine-name">{{ machine.name }}</p>
            <p class="sets-tab__machine-description">{{ machine.description }}</p>
          </div>
          <div class="sets-tab__machine-actions">
            <button
              type="button"
              :aria-label="`Add ${machine.name} machine`"
              @click="addMachine(machine.id)"
            >
              Add
            </button>
            <button
              type="button"
              :aria-label="`Edit ${machine.name}`"
              @click="openBuilder(machine)"
            >
              Edit
            </button>
            <button
              type="button"
              :aria-label="`Export ${machine.name}`"
              @click="exportMachine(machine.id)"
            >
              Export
            </button>
            <button
              type="button"
              :aria-label="`Delete ${machine.name}`"
              @click="userSets.deleteMachine(machine.id)"
            >
              Delete
            </button>
          </div>
        </li>
        <li
          v-for="rack in matchingRacks"
          :key="rack.id"
          class="sets-tab__machine sets-tab__machine--stacked sets-tab__machine--teal"
        >
          <div class="sets-tab__machine-text">
            <p class="sets-tab__machine-name">{{ rack.name }}</p>
            <p class="sets-tab__machine-description">{{ describeRack(rack) }}</p>
          </div>
          <div class="sets-tab__machine-actions">
            <button
              type="button"
              :aria-label="`Add ${rack.name} rack`"
              @click="emit('addRack', rack)"
            >
              Add
            </button>
            <button type="button" :aria-label="`Export ${rack.name}`" @click="exportRack(rack.id)">
              Export
            </button>
            <button
              type="button"
              :aria-label="`Delete ${rack.name}`"
              @click="userSets.deleteRack(rack.id)"
            >
              Delete
            </button>
          </div>
        </li>
      </ul>
    </template>
    <h4 class="sets-tab__group-title">Built in</h4>
    <p v-if="matchingMachines.length === 0" class="sets-tab__empty" role="status">
      No machine matches "{{ searchQuery }}".
    </p>
    <ul class="sets-tab__list">
      <li
        v-for="machine in matchingMachines"
        :key="machine.id"
        :class="['sets-tab__machine', `sets-tab__machine--${machine.finish}`]"
      >
        <div class="sets-tab__machine-text">
          <p class="sets-tab__machine-name">{{ machine.name }}</p>
          <p class="sets-tab__machine-description">{{ machine.description }}</p>
        </div>
        <div class="sets-tab__machine-actions">
          <button
            type="button"
            :aria-label="`Add ${machine.name} machine`"
            @click="addMachine(machine.id)"
          >
            Add
          </button>
        </div>
      </li>
    </ul>
    <MachineBuilderDialog
      v-if="builderDraft !== null"
      :initial-draft="builderDraft"
      :save-errors="builderErrors"
      @save="saveBuilder"
      @cancel="closeBuilder"
    />
  </div>
</template>

<style scoped>
.sets-tab {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
  background: oklch(82% 0.008 250deg);
  color: oklch(24% 0.01 280deg);
}

.sets-tab__actions {
  display: flex;
  gap: var(--spacing-3);
}

.sets-tab__file {
  display: none;
}

.sets-tab__status {
  margin: 0;
  font-size: var(--font-size-sm);
}

.sets-tab__status--error {
  color: oklch(45% 0.15 25deg);
}

.sets-tab__group-title {
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.sets-tab__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.sets-tab__machine {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
  border: 1px solid oklch(0% 0 0deg / 25%);
  border-radius: var(--radius-lg);
  color: oklch(24% 0.01 280deg);
}

.sets-tab__machine--stacked {
  flex-direction: column;
  align-items: flex-start;
}

.sets-tab__machine--cream {
  background: oklch(91% 0.025 90deg);
}

.sets-tab__machine--metal {
  background: oklch(82% 0.008 250deg);
}

.sets-tab__machine--teal {
  background: oklch(36% 0.025 180deg);
  color: oklch(91% 0.025 90deg);
}

.sets-tab__machine-name {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: 700;
}

.sets-tab__machine-description,
.sets-tab__empty {
  margin: 0;
  font-size: var(--font-size-sm);
}

.sets-tab__machine-actions {
  display: flex;
  gap: var(--spacing-3);
}

.sets-tab__machine-actions button {
  padding: 0;
  border: 0;
  background: transparent;
  color: oklch(48% 0.1 300deg);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: 700;
  cursor: pointer;
}

.sets-tab__machine--teal .sets-tab__machine-actions button {
  color: oklch(86% 0.1 95deg);
}
</style>

<style>
.sets-tab .input {
  border-color: oklch(0% 0 0deg / 25%);
  background: oklch(24% 0.01 280deg);
  color: oklch(96% 0.01 90deg);
}
</style>
