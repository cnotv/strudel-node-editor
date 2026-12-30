import { computed, ref } from 'vue'
import type { ComputedRef, Ref, StyleValue } from 'vue'
import { readStorage, writeStorage } from '../utils/storage'
import { clampCodeFontOffset, readStoredCodeFontOffset, readStoredCodeWrap } from './codeAppearance'
import { STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY, STRUDEL_CODE_WRAP_STORAGE_KEY } from './config'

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
