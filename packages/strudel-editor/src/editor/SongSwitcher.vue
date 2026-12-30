<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'radix-vue'
import IconButton from '../components/IconButton.vue'
import type { StrudelExample } from './types'

defineProps<{
  /** The songs loaded lately, newest first, with the one on screen among them. */
  recentSongs: StrudelExample[]
  currentSongId: string
}>()

const emit = defineEmits<{
  select: [songId: string]
}>()

const isOpen = ref(false)

const onPicked = (songId: string): void => {
  isOpen.value = false
  emit('select', songId)
}
</script>

<template>
  <div class="song-switcher">
    <PopoverRoot v-model:open="isOpen">
      <PopoverTrigger as-child>
        <IconButton
          size="sm"
          variant="ghost"
          title="Recent songs"
          aria-label="Recent songs"
          :disabled="recentSongs.length === 0"
        >
          <ChevronDown aria-hidden="true" />
        </IconButton>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent class="song-switcher__list" :side-offset="4" align="start">
          <p class="song-switcher__heading">Recent songs</p>
          <ul class="song-switcher__items">
            <li v-for="song in recentSongs" :key="song.id">
              <button
                type="button"
                class="song-switcher__item"
                :aria-current="song.id === currentSongId ? 'true' : undefined"
                @click="onPicked(song.id)"
              >
                {{ song.label }}
              </button>
            </li>
          </ul>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  </div>
</template>

<style scoped>
.song-switcher {
  display: flex;
  align-items: center;
}
</style>

<!-- The list is portalled out of the component, past what a scoped style reaches. -->
<style>
.song-switcher__list {
  z-index: 100;
  min-width: 14rem;
  max-width: 20rem;
  padding: var(--spacing-2);
  border: var(--spacing-px) solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  box-shadow: var(--shadow-lg);
}

.song-switcher__heading {
  margin: 0 0 var(--spacing-1);
  color: var(--color-muted-foreground);
  font-size: var(--font-size-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.song-switcher__items {
  margin: 0;
  padding: 0;
  list-style: none;
}

.song-switcher__item {
  display: block;
  width: 100%;
  padding: var(--spacing-1) var(--spacing-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--color-foreground);
  font: inherit;
  font-size: var(--font-size-sm);
  text-align: left;
  cursor: pointer;
}

.song-switcher__item:hover,
.song-switcher__item:focus-visible {
  background: var(--color-muted);
}

.song-switcher__item[aria-current='true'] {
  font-weight: 600;
}
</style>
