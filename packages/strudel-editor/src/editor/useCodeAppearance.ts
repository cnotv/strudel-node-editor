import { computed, ref } from 'vue'
import type { ComputedRef, Ref, StyleValue } from 'vue'
import { readStorage, writeStorage } from '../utils/storage'
import {
  clampCodeFontOffset,
  readStoredCodeFontOffset,
  readStoredCodeWrap,
  readStoredStepHighlight
} from './codeAppearance'
import {
  STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY,
  STRUDEL_CODE_WRAP_STORAGE_KEY,
  STRUDEL_STEP_HIGHLIGHT_STORAGE_KEY
} from './config'

type CodeAppearance = {
  codeFontOffset: Ref<number>
  isCodeWrapping: Ref<boolean>
  changeCodeFont: (change: 'larger' | 'smaller' | 'reset') => void
  toggleCodeWrap: () => void
  /** The CSS variables the code editor's theme reads for its text size and line wrapping. */
  codeAppearanceStyle: ComputedRef<StyleValue>
}

const FONT_STEP_PX = 1

/**
 * How the code is drawn: the text size and whether long lines wrap, both remembered between visits.
 * @returns the settings, the actions that change them, and the style that applies them
 */
export const useCodeAppearance = (): CodeAppearance => {
  const codeFontOffset = ref(
    readStoredCodeFontOffset(readStorage(STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY))
  )
  const isCodeWrapping = ref(readStoredCodeWrap(readStorage(STRUDEL_CODE_WRAP_STORAGE_KEY)))

  const changeCodeFont = (change: 'larger' | 'smaller' | 'reset'): void => {
    const changes = { larger: FONT_STEP_PX, smaller: -FONT_STEP_PX }
    codeFontOffset.value =
      change === 'reset' ? 0 : clampCodeFontOffset(codeFontOffset.value + changes[change])
    writeStorage(STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY, String(codeFontOffset.value))
  }

  const toggleCodeWrap = (): void => {
    isCodeWrapping.value = !isCodeWrapping.value
    writeStorage(STRUDEL_CODE_WRAP_STORAGE_KEY, isCodeWrapping.value ? 'on' : 'off')
  }

  const codeAppearanceStyle = computed<StyleValue>(() => ({
    '--strudel-code-font-size': `calc(var(--font-size-md) + ${codeFontOffset.value}px)`,
    '--strudel-code-white-space': isCodeWrapping.value ? 'break-spaces' : 'pre',
    '--strudel-code-overflow-wrap': isCodeWrapping.value ? 'anywhere' : 'normal',
    '--strudel-code-flex-shrink': isCodeWrapping.value ? '1' : '0'
  }))

  return { codeFontOffset, isCodeWrapping, changeCodeFont, toggleCodeWrap, codeAppearanceStyle }
}

type StepHighlight = {
  isHighlightingSteps: Ref<boolean>
  toggleStepHighlight: () => void
}

/**
 * Whether the code boxes the steps that are sounding, remembered between visits. It is made
 * before the editor so that playback can ask it on every frame.
 * @returns the setting and the action that flips it
 */
export const useStepHighlight = (): StepHighlight => {
  const isHighlightingSteps = ref(
    readStoredStepHighlight(readStorage(STRUDEL_STEP_HIGHLIGHT_STORAGE_KEY))
  )

  const toggleStepHighlight = (): void => {
    isHighlightingSteps.value = !isHighlightingSteps.value
    writeStorage(STRUDEL_STEP_HIGHLIGHT_STORAGE_KEY, isHighlightingSteps.value ? 'on' : 'off')
  }

  return { isHighlightingSteps, toggleStepHighlight }
}
