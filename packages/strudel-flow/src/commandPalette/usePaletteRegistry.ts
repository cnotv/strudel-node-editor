import { computed, ref, type ComputedRef } from 'vue'
import type { PaletteCommand, PaletteCommandSource } from './types'

// One palette serves the whole app, so a surface adds commands here instead of building its own.
const sources = ref<{ token: symbol; read: PaletteCommandSource }[]>([])
const isOpen = ref(false)
const initialQuery = ref('')

const allCommands = computed<PaletteCommand[]>(() =>
  sources.value.flatMap((source) => source.read())
)

/**
 * Adds commands to the shared palette. The source is read again whenever what it reads changes,
 * so a list built from reactive state stays current.
 * @param read - returns the commands this surface offers right now
 * @returns a function that removes them again
 */
export const registerPaletteCommands = (read: PaletteCommandSource): (() => void) => {
  const token = Symbol('palette-source')
  sources.value = [...sources.value, { token, read }]
  return () => {
    sources.value = sources.value.filter((source) => source.token !== token)
  }
}

/**
 * The shared palette's state: every registered command and whether it is open.
 * @returns the command list and the controls to open (optionally with a starting search), close and toggle the palette
 */
export const usePaletteRegistry = (): {
  commands: ComputedRef<PaletteCommand[]>
  isOpen: typeof isOpen
  initialQuery: typeof initialQuery
  open: (query?: string) => void
  close: () => void
  toggle: () => void
} => ({
  commands: allCommands,
  isOpen,
  initialQuery,
  open: (query = '') => {
    initialQuery.value = query
    isOpen.value = true
  },
  close: () => {
    isOpen.value = false
  },
  toggle: () => {
    initialQuery.value = ''
    isOpen.value = !isOpen.value
  }
})
