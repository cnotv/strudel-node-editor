import { beforeEach, describe, expect, it } from 'vitest'
import { useCodeAppearance } from './useCodeAppearance'
import {
  STRUDEL_CODE_FONT_OFFSET_MAX_PX,
  STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY,
  STRUDEL_CODE_WRAP_STORAGE_KEY
} from './config'

describe('useCodeAppearance', () => {
  beforeEach(() => localStorage.clear())

  it('starts at the default size with long lines wrapping', () => {
    // Act
    const { codeFontOffset, isCodeWrapping } = useCodeAppearance()

    // Assert
    expect(codeFontOffset.value).toBe(0)
    expect(isCodeWrapping.value).toBe(true)
  })

  it('grows and shrinks the text a pixel at a time and remembers it', () => {
    // Arrange
    const { codeFontOffset, changeCodeFont } = useCodeAppearance()

    // Act
    changeCodeFont('larger')
    changeCodeFont('larger')
    changeCodeFont('smaller')

    // Assert
    expect(codeFontOffset.value).toBe(1)
    expect(localStorage.getItem(STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY)).toBe('1')
  })

  it('stops growing at the limit', () => {
    // Arrange
    const { codeFontOffset, changeCodeFont } = useCodeAppearance()

    // Act
    Array.from({ length: STRUDEL_CODE_FONT_OFFSET_MAX_PX + 5 }).forEach(() =>
      changeCodeFont('larger')
    )

    // Assert
    expect(codeFontOffset.value).toBe(STRUDEL_CODE_FONT_OFFSET_MAX_PX)
  })

  it('returns to the default size on reset', () => {
    // Arrange
    const { codeFontOffset, changeCodeFont } = useCodeAppearance()
    changeCodeFont('larger')

    // Act
    changeCodeFont('reset')

    // Assert
    expect(codeFontOffset.value).toBe(0)
  })

  it('picks up a size stored on an earlier visit', () => {
    // Arrange
    localStorage.setItem(STRUDEL_CODE_FONT_OFFSET_STORAGE_KEY, '3')
    localStorage.setItem(STRUDEL_CODE_WRAP_STORAGE_KEY, 'off')

    // Act
    const { codeFontOffset, isCodeWrapping } = useCodeAppearance()

    // Assert
    expect(codeFontOffset.value).toBe(3)
    expect(isCodeWrapping.value).toBe(false)
  })

  it('turns wrapping off and on and remembers it', () => {
    // Arrange
    const { isCodeWrapping, toggleCodeWrap } = useCodeAppearance()

    // Act
    toggleCodeWrap()
    const storedWhileOff = localStorage.getItem(STRUDEL_CODE_WRAP_STORAGE_KEY)
    toggleCodeWrap()

    // Assert
    expect(storedWhileOff).toBe('off')
    expect(isCodeWrapping.value).toBe(true)
  })

  it('hands the editor the size and wrapping as CSS variables', () => {
    // Arrange
    const { codeAppearanceStyle, changeCodeFont, toggleCodeWrap } = useCodeAppearance()

    // Act
    changeCodeFont('larger')
    toggleCodeWrap()

    // Assert
    expect(codeAppearanceStyle.value).toMatchObject({
      '--strudel-code-font-size': 'calc(var(--font-size-md) + 1px)',
      '--strudel-code-white-space': 'pre',
      '--strudel-code-flex-shrink': '0'
    })
  })
})
