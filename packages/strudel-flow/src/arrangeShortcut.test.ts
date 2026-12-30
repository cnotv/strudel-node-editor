import { describe, expect, it } from 'vitest'
import { isArrangeKey } from './arrangeShortcut'

const press = (
  init: Partial<
    Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat'>
  >
) => new KeyboardEvent('keydown', { bubbles: true, ...init })

describe('isArrangeKey', () => {
  it('accepts Shift+A', () => {
    expect(isArrangeKey(press({ key: 'A', shiftKey: true }))).toBe(true)
  })

  it.each([
    { name: 'a bare A', init: { key: 'a' } },
    { name: 'Shift+F', init: { key: 'F', shiftKey: true } },
    { name: 'Cmd+Shift+A', init: { key: 'A', shiftKey: true, metaKey: true } },
    { name: 'Ctrl+Shift+A', init: { key: 'A', shiftKey: true, ctrlKey: true } },
    { name: 'Alt+Shift+A', init: { key: 'A', shiftKey: true, altKey: true } },
    { name: 'a held key', init: { key: 'A', shiftKey: true, repeat: true } }
  ])('ignores $name', ({ init }) => {
    expect(isArrangeKey(press(init))).toBe(false)
  })

  it('ignores the key while typing in a field', () => {
    const field = document.createElement('input')
    document.body.append(field)
    const event = new KeyboardEvent('keydown', { key: 'A', shiftKey: true, bubbles: true })

    field.dispatchEvent(event)

    expect(isArrangeKey(event)).toBe(false)
    field.remove()
  })
})
