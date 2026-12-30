<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, ChevronRight, ListPlus, Save, Star, X } from 'lucide-vue-next'
import { RouterLink, useRoute } from 'vue-router'
import IconButton from '../../components/IconButton.vue'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import {
  STRUDEL_ANY_STYLE,
  STRUDEL_FAVOURITE_SONGS_STORAGE_KEY,
  STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY,
  STRUDEL_SONG_ORDER_STORAGE_KEY,
  STRUDEL_TEMPO_BANDS
} from '../config'
import {
  filterSongs,
  hasActiveFilters,
  listSongStyles,
  readStoredFavourites,
  toggleFavourite
} from '../songFacets'
import {
  movePatternAfter,
  movePatternBefore,
  readStoredPatternOrder,
  sortPatternsByStoredOrder
} from '../patternOrder'
import { writeStrudelAddress } from '../strudelAddress'
import { readStorage, writeStorage } from '../../utils/storage'
import type { StrudelExample, StrudelTempoBandId } from '../types'

interface PatternGroup {
  id: string
  title: string
  patterns: StrudelExample[]
  deletable: boolean
  saved: boolean
  draggable: boolean
  collapsible?: boolean
}

const props = defineProps<{
  savedPatterns: StrudelExample[]
  songs: StrudelExample[]
  currentCode: string
  queue: StrudelExample[]
  /** The queue entry playing or last played, or -1. */
  queuePosition?: number
}>()

const emit = defineEmits<{
  select: [patternId: string]
  delete: [patternId: string]
  queue: [patternId: string]
  unqueue: [queueIndex: number]
  playQueued: [queueIndex: number]
}>()

const route = useRoute()

const searchQuery = ref('')
const songOrder = ref<string[]>(readStoredPatternOrder(readStorage(STRUDEL_SONG_ORDER_STORAGE_KEY)))
const draggedPatternId = ref<string | null>(null)
const dropTargetPatternId = ref<string | null>(null)

const isSamplesCollapsed = ref(readStorage(STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY) === 'true')

const toggleSamples = (): void => {
  isSamplesCollapsed.value = !isSamplesCollapsed.value
  writeStorage(STRUDEL_SAMPLES_COLLAPSED_STORAGE_KEY, String(isSamplesCollapsed.value))
}

const styleFilter = ref(STRUDEL_ANY_STYLE)
const tempoBandFilter = ref<StrudelTempoBandId | null>(null)
const isFavouritesOnly = ref(false)
const favouriteIds = ref(readStoredFavourites(readStorage(STRUDEL_FAVOURITE_SONGS_STORAGE_KEY)))

const filters = computed(() => ({
  query: searchQuery.value,
  style: styleFilter.value === STRUDEL_ANY_STYLE ? '' : styleFilter.value,
  tempoBand: tempoBandFilter.value,
  favouritesOnly: isFavouritesOnly.value
}))
const isFiltering = computed(() => hasActiveFilters(filters.value))
// Reordering only makes sense on the whole list, so any filter turns it off like a search does.
const isSearching = isFiltering

const styleOptions = computed(() => [
  { value: STRUDEL_ANY_STYLE, label: 'Any style' },
  ...listSongStyles([...props.songs, ...props.savedPatterns]).map((style) => ({
    value: style,
    label: style
  }))
])

const onFavouriteToggled = (songId: string): void => {
  favouriteIds.value = toggleFavourite(favouriteIds.value, songId)
  writeStorage(STRUDEL_FAVOURITE_SONGS_STORAGE_KEY, JSON.stringify(favouriteIds.value))
}

const onTempoBandToggled = (bandId: StrudelTempoBandId): void => {
  tempoBandFilter.value = tempoBandFilter.value === bandId ? null : bandId
}

const clearFilters = (): void => {
  searchQuery.value = ''
  styleFilter.value = STRUDEL_ANY_STYLE
  tempoBandFilter.value = null
  isFavouritesOnly.value = false
}

const orderedSongs = computed(() => sortPatternsByStoredOrder(props.songs, songOrder.value))

const patternGroups = computed<PatternGroup[]>(() => {
  const groups: PatternGroup[] = [
    {
      id: 'saved',
      title: 'Saved',
      patterns: props.savedPatterns,
      deletable: true,
      saved: true,
      draggable: false
    },
    {
      id: 'songs',
      title: 'Samples',
      patterns: orderedSongs.value,
      deletable: false,
      saved: false,
      draggable: true,
      collapsible: true
    }
  ]
  return groups
    .map((group) => ({
      ...group,
      patterns: filterSongs(group.patterns, filters.value, favouriteIds.value)
    }))
    .filter((group) => group.patterns.length > 0)
})

const storeSongOrder = (nextSongIds: string[]): void => {
  songOrder.value = nextSongIds
  writeStorage(STRUDEL_SONG_ORDER_STORAGE_KEY, JSON.stringify(nextSongIds))
}

const onDragStart = (event: DragEvent, patternId: string): void => {
  draggedPatternId.value = patternId
  if (event.dataTransfer !== null) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', patternId)
  }
}

const onDragOver = (event: DragEvent, patternId: string): void => {
  if (draggedPatternId.value === null || draggedPatternId.value === patternId) {
    return
  }
  event.preventDefault()
  if (event.dataTransfer !== null) {
    event.dataTransfer.dropEffect = 'move'
  }
  dropTargetPatternId.value = patternId
}

const onDrop = (patternId: string): void => {
  if (draggedPatternId.value !== null && draggedPatternId.value !== patternId) {
    storeSongOrder(
      movePatternBefore(
        orderedSongs.value.map((song) => song.id),
        draggedPatternId.value,
        patternId
      )
    )
  }
  onDragEnd()
}

const onDragEnd = (): void => {
  draggedPatternId.value = null
  dropTargetPatternId.value = null
}

const onPatternKeydown = (event: KeyboardEvent, patternId: string, patternIds: string[]): void => {
  if (isSearching.value || !event.altKey) {
    return
  }
  const patternIndex = patternIds.indexOf(patternId)
  const isMovingUp = event.key === 'ArrowUp'
  const isMovingDown = event.key === 'ArrowDown'
  if (patternIndex < 0 || (!isMovingUp && !isMovingDown)) {
    return
  }
  const nextPatternIds = isMovingUp
    ? movePatternBefore(patternIds, patternId, patternIds[patternIndex - 1])
    : movePatternAfter(patternIds, patternId, patternIds[patternIndex + 1])
  if (nextPatternIds === patternIds) {
    return
  }
  event.preventDefault()
  storeSongOrder(nextPatternIds)
}

// Shift+click queues. The link's own navigation sets the address; loading here as well reloads a pattern already
// in the address, which would otherwise not change. Any other modified or middle
// click is left to the browser, to open the pattern in a new tab.
const onPatternClick = (event: MouseEvent, patternId: string): void => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey) {
    return
  }
  if (event.shiftKey) {
    event.preventDefault()
    emit('queue', patternId)
    return
  }
  emit('select', patternId)
}
</script>

<template>
  <div class="strudel-patterns">
    <Input
      :model-value="searchQuery"
      class="strudel-patterns__search"
      placeholder="Search music..."
      aria-label="Search music"
      @update:model-value="searchQuery = String($event)"
    />
    <div class="strudel-patterns__filters" role="group" aria-label="Filter songs">
      <Select v-model="styleFilter" aria-label="Style" :options="styleOptions" />
      <Button
        v-for="band in STRUDEL_TEMPO_BANDS"
        :key="band.id"
        size="sm"
        variant="outline"
        class="strudel-patterns__chip"
        :aria-pressed="tempoBandFilter === band.id"
        :title="`${band.label} tempo`"
        @click="onTempoBandToggled(band.id)"
      >
        {{ band.label }}
      </Button>
      <Button
        size="sm"
        variant="outline"
        class="strudel-patterns__chip"
        :aria-pressed="isFavouritesOnly"
        @click="isFavouritesOnly = !isFavouritesOnly"
      >
        <Star aria-hidden="true" />
        Favourites
      </Button>
      <Button v-if="isFiltering" size="sm" variant="ghost" @click="clearFilters">Clear</Button>
    </div>
    <section v-if="queue.length > 0" class="strudel-patterns__group" aria-label="Queue">
      <h3 class="strudel-patterns__group-title">Queue ({{ queue.length }})</h3>
      <ol class="strudel-patterns__list">
        <li
          v-for="(pattern, queueIndex) in queue"
          :key="`${queueIndex}-${pattern.id}`"
          class="strudel-patterns__item"
        >
          <Button
            variant="ghost"
            class="strudel-patterns__link strudel-patterns__queued"
            :aria-current="queueIndex === queuePosition ? 'true' : undefined"
            :title="`Play ${pattern.label}`"
            @click="emit('playQueued', queueIndex)"
          >
            {{ pattern.label }}
          </Button>
          <IconButton
            size="sm"
            :title="`Remove ${pattern.label} from the queue`"
            :aria-label="`Remove ${pattern.label} from the queue`"
            @click="emit('unqueue', queueIndex)"
          >
            <X aria-hidden="true" />
          </IconButton>
        </li>
      </ol>
    </section>
    <section
      v-for="group in patternGroups"
      :key="group.id"
      class="strudel-patterns__group"
      :aria-label="group.title"
    >
      <h3 class="strudel-patterns__group-title">
        <button
          v-if="group.collapsible"
          type="button"
          class="strudel-patterns__group-toggle"
          :aria-expanded="!isSamplesCollapsed || isSearching"
          @click="toggleSamples"
        >
          <component
            :is="isSamplesCollapsed && !isSearching ? ChevronRight : ChevronDown"
            aria-hidden="true"
          />
          {{ group.title }} ({{ group.patterns.length }})
        </button>
        <template v-else>{{ group.title }} ({{ group.patterns.length }})</template>
      </h3>
      <ul
        v-show="!group.collapsible || !isSamplesCollapsed || isSearching"
        class="strudel-patterns__list"
      >
        <li
          v-for="pattern in group.patterns"
          :key="pattern.id"
          class="strudel-patterns__item"
          :class="{
            'strudel-patterns__item--dragging': draggedPatternId === pattern.id,
            'strudel-patterns__item--drop-target':
              dropTargetPatternId === pattern.id && draggedPatternId !== pattern.id
          }"
          :draggable="group.draggable && !isSearching"
          @dragstart="onDragStart($event, pattern.id)"
          @dragover="onDragOver($event, pattern.id)"
          @dragleave="dropTargetPatternId = null"
          @drop.prevent="onDrop(pattern.id)"
          @dragend="onDragEnd"
        >
          <Save v-if="group.saved" class="strudel-patterns__saved-icon" aria-hidden="true" />
          <RouterLink
            class="strudel-patterns__link"
            :to="{ query: writeStrudelAddress(route.query, { patternId: pattern.id }) }"
            :aria-current="pattern.code === currentCode ? 'true' : undefined"
            :aria-keyshortcuts="
              group.draggable && !isSearching ? 'Alt+ArrowUp Alt+ArrowDown' : undefined
            "
            :title="
              group.draggable && !isSearching
                ? 'Shift+click queues it. Drag to reorder. Alt+Arrow keys move it.'
                : 'Shift+click queues it.'
            "
            @click="onPatternClick($event, pattern.id)"
            @keydown="
              group.draggable &&
              onPatternKeydown(
                $event,
                pattern.id,
                group.patterns.map((groupPattern) => groupPattern.id)
              )
            "
          >
            {{ pattern.label }}
          </RouterLink>
          <IconButton
            size="sm"
            class="strudel-patterns__favourite"
            :class="{ 'strudel-patterns__favourite--on': favouriteIds.includes(pattern.id) }"
            :title="
              favouriteIds.includes(pattern.id)
                ? `Remove ${pattern.label} from favourites`
                : `Add ${pattern.label} to favourites`
            "
            :aria-label="
              favouriteIds.includes(pattern.id)
                ? `Remove ${pattern.label} from favourites`
                : `Add ${pattern.label} to favourites`
            "
            :aria-pressed="favouriteIds.includes(pattern.id)"
            @click="onFavouriteToggled(pattern.id)"
          >
            <Star aria-hidden="true" />
          </IconButton>
          <IconButton
            class="strudel-patterns__queue-button"
            size="sm"
            :title="`Queue ${pattern.label}`"
            :aria-label="`Queue ${pattern.label}`"
            @click="emit('queue', pattern.id)"
          >
            <ListPlus aria-hidden="true" />
          </IconButton>
          <IconButton
            v-if="group.deletable"
            size="sm"
            :title="`Delete ${pattern.label}`"
            :aria-label="`Delete ${pattern.label}`"
            @click="emit('delete', pattern.id)"
          >
            <X aria-hidden="true" />
          </IconButton>
        </li>
      </ul>
    </section>
    <p v-if="patternGroups.length === 0" class="strudel-patterns__empty">
      {{ isSearching ? 'No patterns found' : 'Nothing here yet' }}
    </p>
  </div>
</template>

<style scoped>
.strudel-patterns {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3) var(--spacing-4);
}

.strudel-patterns__search {
  height: var(--btn-sm-height);
  font-size: var(--font-size-sm);
}

.strudel-patterns__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-1);
}

.strudel-patterns__chip svg {
  width: var(--spacing-3);
  height: var(--spacing-3);
}

.strudel-patterns__chip[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: var(--color-muted);
}

.strudel-patterns__favourite--on svg {
  fill: currentcolor;
}

.strudel-patterns__group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-px);
}

.strudel-patterns__group-title {
  margin: var(--spacing-1) var(--spacing-2) 0;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-muted-foreground);
  text-transform: uppercase;
}

.strudel-patterns__group-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.strudel-patterns__group-toggle svg {
  width: var(--font-size-sm);
  height: var(--font-size-sm);
}

.strudel-patterns__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-px);
}

.strudel-patterns__item {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
  min-width: 0;
  border-radius: var(--radius-md);
}

.strudel-patterns__item--dragging {
  opacity: var(--opacity-muted);
}

.strudel-patterns__item--drop-target {
  border-radius: 0;
  box-shadow: inset 0 var(--spacing-px) 0 var(--color-ring);
}

.strudel-patterns__saved-icon {
  flex-shrink: 0;
  width: var(--font-size-sm);
  height: var(--font-size-sm);
  color: var(--color-muted-foreground);
}

.strudel-patterns__link {
  display: block;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  padding: var(--spacing-1) var(--spacing-2);
  border-radius: var(--radius-md);
  color: var(--color-foreground);
  font-size: var(--font-size-sm);
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background-color 0.15s;
}

/* The library button's own height and centring give way to the look of the song links. */
.strudel-patterns__queued.strudel-patterns__link {
  height: auto;
  justify-content: flex-start;
  text-align: left;
  font-weight: 400;
}

.strudel-patterns__link:hover,
.strudel-patterns__link[aria-current='true'] {
  background: var(--color-secondary);
}

.strudel-patterns__link:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--color-ring);
}

/* A mouse comes with a keyboard, where Shift+click queues. */
@media (pointer: fine) {
  .strudel-patterns__queue-button {
    display: none;
  }
}

.strudel-patterns__empty {
  color: var(--color-muted-foreground);
  font-size: var(--font-size-sm);
  text-align: center;
  padding: var(--spacing-4);
}
</style>
