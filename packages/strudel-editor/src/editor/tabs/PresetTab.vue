<script setup lang="ts">
import { computed, ref } from 'vue'
import { BookOpen, Minus, Plus, VolumeX } from 'lucide-vue-next'
import { Button } from '../../components/ui/button'
import { Select } from '../../components/ui/select'
import { STRUDEL_STYLE_PICKER_DETECT } from '../config'
import type {
  StrudelGenrePreset,
  StrudelHint,
  StrudelHintAction,
  StrudelHintKind,
  StrudelMusicStyle,
  StrudelMusicStyleId,
  StrudelStyleDetection,
  StrudelStyleSource
} from '../types'

const props = defineProps<{
  presets: StrudelGenrePreset[]
  musicStyles: StrudelMusicStyle[]
  pickedStyleId: StrudelMusicStyleId | null
  detection: StrudelStyleDetection | null
  hints: StrudelHint[]
}>()

const emit = defineEmits<{
  pick: [styleId: StrudelMusicStyleId | null]
  apply: [hintId: string]
  load: [presetId: string]
}>()

const pickedPresetId = ref('')
const pickedPreset = computed(() =>
  props.presets.find((preset) => preset.id === pickedPresetId.value)
)
const presetOptions = computed(() =>
  props.presets.map((preset) => ({ value: preset.id, label: preset.label }))
)

const SOURCE_DESCRIPTIONS: Record<StrudelStyleSource, string> = {
  picker: 'picked here',
  comment: 'from the first-line comment',
  code: 'guessed from the tempo and sounds. Name it in the first line, or pick one, to be sure'
}

const ACTION_ICONS: Record<StrudelHintAction, typeof Plus> = {
  Add: Plus,
  Mute: VolumeX,
  Remove: Minus
}

const MISSING_KINDS: StrudelHintKind[] = ['tempo', 'instrument', 'visual']

const hintsOfKinds = (kinds: StrudelHintKind[]): StrudelHint[] =>
  props.hints.filter((hint) => kinds.includes(hint.kind))

// Review what is there before adding to it, then fill what the style is missing, then keep
// going. The missing group always shows, so an empty one can say the pattern is complete.
const hintSections = computed(() => {
  const styleLabel = props.detection?.style.label ?? ''
  return [
    {
      id: 'review',
      title: 'Review what is there',
      hints: hintsOfKinds(['review']),
      emptyText: null
    },
    {
      id: 'missing',
      title: `Missing for ${styleLabel}`,
      hints: hintsOfKinds(MISSING_KINDS),
      emptyText: `Nothing missing: this pattern has the tempo, instruments and visuals ${styleLabel} usually has.`
    },
    { id: 'ideas', title: 'Keep going', hints: hintsOfKinds(['idea']), emptyText: null }
  ].filter((section) => section.hints.length > 0 || section.emptyText !== null)
})

const styleOptions = computed(() => [
  { value: STRUDEL_STYLE_PICKER_DETECT, label: 'Detect from the code' },
  ...props.musicStyles.map((style) => ({ value: style.id, label: style.label }))
])

const styleSummary = computed(() =>
  props.detection === null
    ? 'No style found yet.'
    : `${props.detection.style.label}, ${SOURCE_DESCRIPTIONS[props.detection.source]}.`
)

const onStylePicked = (value: string): void => {
  const pickedStyle = props.musicStyles.find((style) => style.id === value)
  emit('pick', pickedStyle?.id ?? null)
}
</script>

<template>
  <div class="strudel-preset">
    <h3 class="strudel-preset__heading">preset</h3>
    <div class="strudel-preset__picker">
      <span class="strudel-preset__picker-label">Genre</span>
      <Select v-model="pickedPresetId" :options="presetOptions" placeholder="Choose a genre" />
    </div>
    <section v-if="pickedPreset" class="strudel-preset__genre" :aria-label="pickedPreset.label">
      <ul class="strudel-preset__tips">
        <li v-for="tip in pickedPreset.tips" :key="tip">{{ tip }}</li>
      </ul>
      <div class="strudel-preset__actions">
        <Button size="sm" @click="emit('load', pickedPreset.id)">Load pattern</Button>
        <a :href="pickedPreset.documentationUrl" target="_blank" rel="noopener noreferrer">
          <BookOpen aria-hidden="true" />
          {{ pickedPreset.label }} docs
        </a>
      </div>
    </section>
    <h4 class="strudel-preset__section-title">Tips for your code</h4>
    <div class="strudel-preset__picker">
      <span class="strudel-preset__picker-label">Style</span>
      <Select
        :model-value="pickedStyleId ?? STRUDEL_STYLE_PICKER_DETECT"
        :options="styleOptions"
        @update:model-value="onStylePicked"
      />
    </div>
    <p class="strudel-preset__style">{{ styleSummary }}</p>
    <p v-if="detection === null" class="strudel-preset__empty">
      Name a style in the first line, such as <code>// techno</code>, or pick one above.
    </p>
    <template v-else>
      <section
        v-for="section in hintSections"
        :key="section.id"
        class="strudel-preset__section"
        :aria-labelledby="`strudel-preset-${section.id}`"
      >
        <h4 :id="`strudel-preset-${section.id}`" class="strudel-preset__section-title">
          {{ section.title }}
        </h4>
        <p v-if="section.hints.length === 0" class="strudel-preset__empty">
          {{ section.emptyText }}
        </p>
        <ul v-else class="strudel-preset__list">
          <li v-for="hint in section.hints" :key="hint.id" class="strudel-preset__item">
            <div class="strudel-preset__item-text">
              <p class="strudel-preset__title">{{ hint.title }}</p>
              <p class="strudel-preset__reason">{{ hint.reason }}</p>
              <code class="strudel-preset__snippet">{{ hint.snippet }}</code>
            </div>
            <Button
              size="sm"
              variant="secondary"
              :aria-label="`${hint.actionLabel}: ${hint.title}`"
              @click="emit('apply', hint.id)"
            >
              <component :is="ACTION_ICONS[hint.actionLabel]" aria-hidden="true" />
              {{ hint.actionLabel }}
            </Button>
          </li>
        </ul>
      </section>
      <p class="strudel-preset__tip">
        Happy with it? Save it in the patterns tab, then build a variation on a copy.
      </p>
    </template>
  </div>
</template>

<style scoped>
.strudel-preset {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
  font-size: var(--font-size-md);
}

.strudel-preset__heading {
  font-size: var(--font-size-lg);
  font-weight: 700;
  margin: 0;
}

.strudel-preset__picker {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: center;
  gap: var(--spacing-2);
}

.strudel-preset__picker-label,
.strudel-preset__style,
.strudel-preset__reason {
  color: var(--color-muted-foreground);
}

.strudel-preset__style,
.strudel-preset__empty,
.strudel-preset__title,
.strudel-preset__reason {
  margin: 0;
}

.strudel-preset__genre {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.strudel-preset__tips {
  margin: 0;
  padding-left: var(--spacing-4);
}

.strudel-preset__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-3);
}

.strudel-preset__actions a {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  color: inherit;
}

.strudel-preset__actions svg {
  width: 1em;
  height: 1em;
}

.strudel-preset__section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.strudel-preset__section-title {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-muted-foreground);
  text-transform: uppercase;
}

.strudel-preset__tip {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-preset__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.strudel-preset__item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.strudel-preset__item-text {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  min-width: 0;
}

.strudel-preset__title {
  font-weight: 600;
}

.strudel-preset__reason {
  font-size: var(--font-size-sm);
}

.strudel-preset__snippet {
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  overflow-wrap: anywhere;
}
</style>
