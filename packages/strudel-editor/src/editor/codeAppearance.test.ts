import { describe, expect, it } from 'vitest'
import {
  clampCodeFontOffset,
  readCodeFontKeyAction,
  readStoredCodeFontOffset,
  readStoredCodeWrap
} from './codeAppearance'
import { STRUDEL_CODE_FONT_OFFSET_MAX_PX, STRUDEL_CODE_FONT_OFFSET_MIN_PX } from './config'

describe('clampCodeFontOffset', () => {
  it.each([
    [0, 0],
    [3, 3],
    [100, STRUDEL_CODE_FONT_OFFSET_MAX_PX],
    [-100, STRUDEL_CODE_FONT_OFFSET_MIN_PX]
  ])('turns %s into %s', (wanted, expected) => {
    // Act
    const offset = clampCodeFontOffset(wanted)

    // Assert
    expect(offset).toBe(expected)
  })
})

describe('readStoredCodeFontOffset', () => {
  it.each([
    [null, 0],
    ['2', 2],
    ['-3', -3],
    ['99', STRUDEL_CODE_FONT_OFFSET_MAX_PX],
    ['big', 0],
    ['1.5', 0],
    ['', 0]
  ])('reads %j as %s', (stored, expected) => {
    // Act
    const offset = readStoredCodeFontOffset(stored)

    // Assert
    expect(offset).toBe(expected)
  })
})

describe('readStoredCodeWrap', () => {
  it.each([
    [null, true],
    ['on', true],
    ['off', false],
    ['anything else', true]
  ])('reads %j as %s', (stored, expected) => {
    // Act
    const isWrapping = readStoredCodeWrap(stored)

    // Assert
    expect(isWrapping).toBe(expected)
  })
})

describe('readCodeFontKeyAction', () => {
  const press = (
    key: string,
    modifiers: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }
  ) => ({
    key,
    code: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...modifiers
  })

  it.each([
    ['=', 'larger'],
    ['+', 'larger'],
    ['-', 'smaller'],
    ['0', 'reset']
  ])('reads Ctrl or Cmd plus %s as %s', (key, expected) => {
    // Act
    const actions = [{ ctrlKey: true }, { metaKey: true }].map((modifier) =>
      readCodeFontKeyAction(press(key, modifier))
    )

    // Assert
    expect(actions).toEqual([expected, expected])
  })

  it('ignores the keys without Cmd or Ctrl, and with Alt, which the rail uses', () => {
    // Act
    const plain = readCodeFontKeyAction(press('=', {}))
    const withAlt = readCodeFontKeyAction(press('0', { ctrlKey: true, altKey: true }))

    // Assert
    expect([plain, withAlt]).toEqual([null, null])
  })
})
