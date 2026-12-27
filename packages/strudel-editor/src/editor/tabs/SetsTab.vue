<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import { BUILT_IN_MACHINES, createStrudelFlowMachineData } from '@webgamekit/strudel-flow'
import type { StrudelFlowNodeData, StrudelFlowNodeKind } from '@webgamekit/strudel-flow'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'

const emit = defineEmits<{
  addNode: [kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData]
}>()

const searchQuery = ref('')

const matchingMachines = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return BUILT_IN_MACHINES.filter((machine) =>
    `${machine.name} ${machine.description} ${machine.category}`.toLowerCase().includes(query)
  )
})

const setSearchQuery = (query: string | number): void => {
  searchQuery.value = String(query)
}

const addMachine = (machineId: string): void => {
  emit('addNode', 'machine', createStrudelFlowMachineData(machineId))
}
</script>

<template>
  <div class="sets-tab">
    <Input
      :model-value="searchQuery"
      placeholder="Search machines"
      aria-label="Search machines"
      @update:model-value="setSearchQuery"
    />
    <h4 class="sets-tab__group-title">Built in</h4>
    <p v-if="matchingMachines.length === 0" class="sets-tab__empty" role="status">
      No machine matches "{{ searchQuery }}".
    </p>
    <ul class="sets-tab__list">
      <li v-for="machine in matchingMachines" :key="machine.id" class="sets-tab__machine">
        <div class="sets-tab__machine-text">
          <p class="sets-tab__machine-name">{{ machine.name }}</p>
          <p class="sets-tab__machine-description">{{ machine.description }}</p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          :aria-label="`Add ${machine.name} machine`"
          @click="addMachine(machine.id)"
        >
          <Plus aria-hidden="true" />
          Add
        </Button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.sets-tab {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
}

.sets-tab__group-title {
  margin: 0;
  color: var(--color-muted-foreground);
  font-size: var(--font-size-xs);
  font-weight: 600;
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
  border-radius: var(--radius-lg);
  background: var(--panel-item-bg);
}

.sets-tab__machine-name {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: 600;
}

.sets-tab__machine-description,
.sets-tab__empty {
  margin: 0;
  color: var(--color-muted-foreground);
  font-size: var(--font-size-sm);
}
</style>
