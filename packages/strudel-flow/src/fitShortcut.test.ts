import { describe, expect, it } from 'vitest'
import { readFitRequest } from './fitShortcut'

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

describe('readFitRequest', () => {
  it('frames the selection on F and the playing nodes on Shift+F', () => {
    expect(readFitRequest(press({ key: 'f' }), ['a'], ['b'])).toEqual({ nodeIds: ['a'] })
    expect(readFitRequest(press({ key: 'F', shiftKey: true }), ['a'], ['b'])).toEqual({
      nodeIds: ['b']
    })
  })

  it('passes an empty list through so the canvas frames everything', () => {
    expect(readFitRequest(press({ key: 'f' }), [], ['b'])).toEqual({ nodeIds: [] })
  })

  it.each([
    { name: 'another letter', init: { key: 'g' } },
    { name: 'Ctrl+F', init: { key: 'f', ctrlKey: true } },
    { name: 'Cmd+F', init: { key: 'f', metaKey: true } },
    { name: 'Alt+F', init: { key: 'f', altKey: true } },
    { name: 'a held key', init: { key: 'f', repeat: true } }
  ])('ignores $name', ({ init }) => {
    expect(readFitRequest(press(init), ['a'], ['b'])).toBeNull()
  })

  it.each(['input', 'textarea', 'select', 'button'])('ignores a key typed in a %s', (tag) => {
    const field = document.createElement(tag)

    expect(readFitRequest(press({ key: 'f' }, field), ['a'], [])).toBeNull()
  })
})
