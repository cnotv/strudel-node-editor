import { describe, expect, it } from 'vitest'
import { formatShortcutKeys, readShortcutAction, STRUDEL_SHORTCUT_ROWS } from './shortcuts'
import type { StrudelShortcutFocus, StrudelShortcutKeyEvent } from './types'

const press = (overrides: Partial<StrudelShortcutKeyEvent>): StrudelShortcutKeyEvent => ({
  key: '',
  code: '',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...overrides
})

const freeFocus: StrudelShortcutFocus = { isTyping: false, isOnCanvas: false, isOnControl: false }

describe('readShortcutAction', () => {
  it.each([
    [{ key: ' ', code: 'Space' }, { type: 'playPause' }],
    [{ key: '.', code: 'Period' }, { type: 'stop' }],
    [{ key: 'l', code: 'KeyL' }, { type: 'toggleLoop' }],
    [{ key: 'L', code: 'KeyL', shiftKey: true }, { type: 'toggleLoop' }],
    [{ key: '?', code: 'Slash', shiftKey: true }, { type: 'toggleShortcuts' }]
  ])('reads %j as %j when focus is free', (keyPress, expectedAction) => {
    // Act
    const action = readShortcutAction(press(keyPress), freeFocus)

    // Assert
    expect(action).toEqual(expectedAction)
  })

  it.each([
    ['a text field', { ...freeFocus, isTyping: true }],
    ['the node canvas', { ...freeFocus, isOnCanvas: true }]
  ])('leaves Space and letters alone in %s', (_place, focus) => {
    // Act
    const actions = [' ', 'l', '.', '?'].map((key) => readShortcutAction(press({ key }), focus))

    // Assert
    expect(actions).toEqual([null, null, null, null])
  })

  it('leaves Space to a focused button, which it already presses', () => {
    // Act
    const action = readShortcutAction(press({ key: ' ' }), { ...freeFocus, isOnControl: true })

    // Assert
    expect(action).toBeNull()
  })

  it('still lets a letter key work while a button has focus', () => {
    // Act
    const action = readShortcutAction(press({ key: 'l' }), { ...freeFocus, isOnControl: true })

    // Assert
    expect(action).toEqual({ type: 'toggleLoop' })
  })

  it.each([[{ ctrlKey: true }], [{ metaKey: true }]])(
    'saves on Ctrl or Cmd plus S, even in a text field: %j',
    (modifier) => {
      // Act
      const action = readShortcutAction(press({ key: 's', ...modifier }), {
        ...freeFocus,
        isTyping: true
      })

      // Assert
      expect(action).toEqual({ type: 'save' })
    }
  )

  it.each([
    ['Digit1', 1],
    ['Digit5', 5],
    ['Digit9', 9]
  ])(
    'opens panel %s with Alt, by key position so the Mac symbol does not matter',
    (code, panelNumber) => {
      // Act
      const action = readShortcutAction(press({ key: '¡', code, altKey: true }), freeFocus)

      // Assert
      expect(action).toEqual({ type: 'openPanel', panelNumber })
    }
  )

  it('ignores Alt plus 0 and a plain digit, which the canvas keeps', () => {
    // Act
    const altZero = readShortcutAction(press({ key: '0', code: 'Digit0', altKey: true }), freeFocus)
    const plainOne = readShortcutAction(press({ key: '1', code: 'Digit1' }), freeFocus)

    // Assert
    expect([altZero, plainOne]).toEqual([null, null])
  })

  it('does not take Ctrl plus L or Cmd plus L from the browser', () => {
    // Act
    const action = readShortcutAction(press({ key: 'l', ctrlKey: true }), freeFocus)

    // Assert
    expect(action).toBeNull()
  })
})

describe('STRUDEL_SHORTCUT_ROWS', () => {
  it('lists every action the editor handles', () => {
    // Act
    const keys = STRUDEL_SHORTCUT_ROWS.map(({ keys: rowKeys }) => rowKeys)

    // Assert
    expect(keys).toEqual(
      expect.arrayContaining(['Space', '.', 'L', 'Mod+S', 'Alt+1 to Alt+9', '?'])
    )
  })
})

describe('formatShortcutKeys', () => {
  it.each([
    [true, 'Cmd+S'],
    [false, 'Ctrl+S']
  ])('writes Mod for a Mac as %s: %s', (isMac, expectedKeys) => {
    // Act
    const keys = formatShortcutKeys('Mod+S', isMac)

    // Assert
    expect(keys).toBe(expectedKeys)
  })

  it('leaves keys without Mod as they are', () => {
    // Act
    const keys = formatShortcutKeys('Alt+1 to Alt+9', true)

    // Assert
    expect(keys).toBe('Alt+1 to Alt+9')
  })
})
