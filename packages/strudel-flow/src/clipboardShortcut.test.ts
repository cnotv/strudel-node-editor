import { describe, expect, it } from 'vitest'
import { readClipboardAction } from './clipboardShortcut'

type KeyInit = Partial<
  Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat'>
>

const press = (init: KeyInit, target?: HTMLElement): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, ...init })
  if (target !== undefined) {
    Object.defineProperty(event, 'target', { value: target })
  }
  return event
}

describe('readClipboardAction', () => {
  it.each([
    { key: 'c', action: 'copy' },
    { key: 'v', action: 'paste' },
    { key: 'd', action: 'duplicate' },
    { key: 'D', action: 'duplicate' }
  ])('reads Ctrl and Cmd plus $key as $action', ({ key, action }) => {
    expect(readClipboardAction(press({ key, ctrlKey: true }))).toBe(action)
    expect(readClipboardAction(press({ key, metaKey: true }))).toBe(action)
  })

  it.each([
    { name: 'a bare letter', init: { key: 'c' } },
    { name: 'another letter', init: { key: 'x', ctrlKey: true } },
    { name: 'Shift', init: { key: 'c', ctrlKey: true, shiftKey: true } },
    { name: 'Alt', init: { key: 'c', ctrlKey: true, altKey: true } },
    { name: 'both Ctrl and Cmd', init: { key: 'c', ctrlKey: true, metaKey: true } },
    { name: 'a held key', init: { key: 'c', ctrlKey: true, repeat: true } }
  ])('ignores $name', ({ init }) => {
    expect(readClipboardAction(press(init))).toBeNull()
  })

  it.each(['input', 'textarea', 'select', 'button'])('ignores a key typed in a %s', (tag) => {
    expect(
      readClipboardAction(press({ key: 'c', ctrlKey: true }, document.createElement(tag)))
    ).toBeNull()
  })
})
