<script setup lang="ts">
import { ref } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { Ellipsis, SquareCode, X } from 'lucide-vue-next'
import StrudelFlowNodeBody from './StrudelFlowNodeBody.vue'
import { isStrudelFlowFaceplate } from '../faceplate'
import { getStrudelFlowNodeDefinition } from '../nodeDefinitions'
import type {
  StrudelFlowNode,
  StrudelFlowNodeData,
  StrudelFlowPartGroup,
  StrudelFlowSampleGroup
} from '../types'

const props = defineProps<{
  group: StrudelFlowPartGroup
  members: StrudelFlowNode[]
  sampleGroups?: StrudelFlowSampleGroup[]
  voiceGroups?: StrudelFlowSampleGroup[]
}>()

const emit = defineEmits<{
  update: [nodeId: string, data: StrudelFlowNodeData]
  remove: [nodeId: string]
  showCode: [nodeId: string]
}>()

const isMenuOpen = ref(false)

const titleOf = (member: StrudelFlowNode): string =>
  member.data.kind === 'function'
    ? member.data.name
    : getStrudelFlowNodeDefinition(member.data).title

const onShowCode = (): void => {
  isMenuOpen.value = false
  emit('showCode', props.group.tailId)
}
</script>

<template>
  <article class="strudel-flow-part-panel" :aria-label="`${group.name} instrument`">
    <Handle
      type="target"
      :position="Position.Left"
      class="strudel-flow-node__handle strudel-flow-node__handle--input"
      :aria-label="`${group.name} input`"
    />
    <span class="strudel-flow-part-panel__screw strudel-flow-part-panel__screw--start" />
    <span class="strudel-flow-part-panel__screw strudel-flow-part-panel__screw--end" />
    <header class="strudel-flow-part-panel__header">
      <h3 class="strudel-flow-part-panel__name">{{ group.name }}</h3>
      <button
        type="button"
        class="strudel-flow-node__action nodrag"
        :aria-label="`${group.name} options`"
        :aria-expanded="isMenuOpen"
        @click.stop="isMenuOpen = !isMenuOpen"
      >
        <Ellipsis aria-hidden="true" />
      </button>
      <div v-if="isMenuOpen" class="strudel-flow-node__menu nodrag" role="menu">
        <button
          type="button"
          class="strudel-flow-node__menu-item"
          role="menuitem"
          @click.stop="onShowCode"
        >
          <SquareCode aria-hidden="true" />
          Go to code
        </button>
      </div>
    </header>
    <span class="strudel-flow-part-panel__stripe" />
    <div class="strudel-flow-part-panel__sections nodrag">
      <section
        v-for="member in members"
        :key="member.id"
        :class="[
          'strudel-flow-part-panel__section',
          { 'strudel-flow-part-panel__section--bare': isStrudelFlowFaceplate(member.data) }
        ]"
      >
        <header v-if="!isStrudelFlowFaceplate(member.data)" class="strudel-flow-part-panel__title">
          <h4>{{ titleOf(member) }}</h4>
          <button
            type="button"
            class="strudel-flow-part-panel__remove"
            :aria-label="`Remove ${titleOf(member)}`"
            @click="emit('remove', member.id)"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <StrudelFlowNodeBody
          :id="member.id"
          :data="member.data"
          :sample-groups="sampleGroups"
          :voice-groups="voiceGroups"
          @update="emit('update', member.id, $event)"
        />
      </section>
    </div>
    <Handle
      type="source"
      :position="Position.Right"
      class="strudel-flow-node__handle strudel-flow-node__handle--output"
      :aria-label="`${group.name} output`"
    />
  </article>
</template>
