<script setup lang="ts">
import { computed, ref } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { Ellipsis, SquareCode, X } from 'lucide-vue-next'
import StrudelFlowMuteSolo from './StrudelFlowMuteSolo.vue'
import StrudelFlowNodeBody from './StrudelFlowNodeBody.vue'
import { generateStrudelFlowPartPattern, groupStrudelFlowPartSections } from '../partSections'
import { isStrudelFlowDataMuted, toggleStrudelFlowMute } from '../muteSolo'
import { isStrudelFlowInstrument } from '../nodeDefaults'
import type {
  StrudelFlowNode,
  StrudelFlowNodeData,
  StrudelFlowPartGroup,
  StrudelFlowSampleGroup
} from '../types'

const props = defineProps<{
  group: StrudelFlowPartGroup
  members: StrudelFlowNode[]
  isSoloed?: boolean
  sampleGroups?: StrudelFlowSampleGroup[]
  voiceGroups?: StrudelFlowSampleGroup[]
}>()

const emit = defineEmits<{
  update: [nodeId: string, data: StrudelFlowNodeData]
  remove: [nodeId: string]
  showCode: [nodeId: string]
  solo: [nodeId: string]
}>()

const isMenuOpen = ref(false)

const sections = computed(() => groupStrudelFlowPartSections(props.members))
const patternText = computed(() =>
  props.members.some((member) => isStrudelFlowInstrument(member.data))
    ? generateStrudelFlowPartPattern(props.members)
    : ''
)
const instruments = computed(() =>
  props.members.filter((member) => isStrudelFlowInstrument(member.data))
)
const isMuted = computed(
  () =>
    instruments.value.length > 0 &&
    instruments.value.every((member) => isStrudelFlowDataMuted(member.data))
)

// Muting a part mutes every instrument in it, so it is one switch whatever the part is made of.
const onMuteToggle = (): void => {
  instruments.value.forEach((member) => {
    if (isStrudelFlowDataMuted(member.data) === isMuted.value) {
      emit('update', member.id, toggleStrudelFlowMute(member.data))
    }
  })
}

const onSolo = (): void => {
  const [first] = instruments.value
  if (first !== undefined) {
    emit('solo', first.id)
  }
}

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
      <div class="strudel-flow-part-panel__actions">
        <StrudelFlowMuteSolo
          :title="group.name"
          :is-muted="isMuted"
          :is-soloed="isSoloed === true"
          :can-mute="instruments.length > 0"
          :can-solo="instruments.length > 0"
          button-class="strudel-flow-node__action"
          @solo="onSolo"
          @mute="onMuteToggle"
        />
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
      </div>
    </header>
    <span class="strudel-flow-part-panel__stripe" />
    <div class="strudel-flow-part-panel__sections nodrag">
      <section
        v-for="section in sections"
        :key="section.members[0]?.id"
        :class="[
          'strudel-flow-part-panel__section',
          `strudel-flow-part-panel__section--${section.kind}`
        ]"
      >
        <h4 class="strudel-flow-part-panel__title">{{ section.title }}</h4>
        <div
          v-for="member in section.members"
          :key="member.id"
          class="strudel-flow-part-panel__member"
        >
          <StrudelFlowNodeBody
            :id="member.id"
            :data="member.data"
            :sample-groups="sampleGroups"
            :voice-groups="voiceGroups"
            @update="emit('update', member.id, $event)"
          />
          <button
            type="button"
            class="strudel-flow-part-panel__remove"
            :aria-label="`Remove ${section.title} node`"
            @click="emit('remove', member.id)"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
    <div v-if="patternText" class="strudel-flow-part-panel__display nodrag">
      <span class="strudel-flow-part-panel__display-label">Pattern display</span>
      <pre class="strudel-flow-part-panel__code">{{ patternText }}</pre>
    </div>
    <Handle
      type="source"
      :position="Position.Right"
      class="strudel-flow-node__handle strudel-flow-node__handle--output"
      :aria-label="`${group.name} output`"
    />
  </article>
</template>
