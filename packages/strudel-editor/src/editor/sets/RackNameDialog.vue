<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import SetsDialog from './SetsDialog.vue'

const emit = defineEmits<{
  save: [name: string]
  cancel: []
}>()

const rackName = ref('')

const setRackName = (name: string | number): void => {
  rackName.value = String(name)
}

const save = (): void => {
  if (rackName.value.trim().length > 0) {
    emit('save', rackName.value.trim())
  }
}
</script>

<template>
  <SetsDialog title="Name the rack" @close="emit('cancel')">
    <form class="rack-name" @submit.prevent="save">
      <Input
        :model-value="rackName"
        placeholder="Dub rack"
        aria-label="Rack name"
        @update:model-value="setRackName"
      />
      <div class="rack-name__actions">
        <Button type="submit" :disabled="rackName.trim().length === 0">Save rack</Button>
        <Button type="button" variant="outline" @click="emit('cancel')">Cancel</Button>
      </div>
    </form>
  </SetsDialog>
</template>

<style scoped>
.rack-name {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.rack-name__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-3);
}
</style>
