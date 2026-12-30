import { describe, expect, it } from 'vitest'
import { parseSavedViews, readViewRequest, withSavedView } from './savedViews'

type KeyInit = Partial<
  Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat'>
>

const press = (init: KeyInit, target?: HTMLElement): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, ...init })
  if (target !== undefined) {
    Object.defineProperty(event, 'target', { value: target })
  }
  return event
}

describe('readViewRequest', () => {
  it('recalls a view on a number key and saves it with Shift, reading the physical key', () => {
    expect(readViewRequest(press({ code: 'Digit3', key: '3' }))).toEqual({
      slot: '3',
      action: 'recall'
    })
    expect(readViewRequest(press({ code: 'Digit3', key: '#', shiftKey: true }))).toEqual({
      slot: '3',
      action: 'save'
    })
  })

  it.each([
    { name: 'zero', init: { code: 'Digit0' } },
    { name: 'a letter', init: { code: 'KeyF' } },
    { name: 'Ctrl plus a number', init: { code: 'Digit1', ctrlKey: true } },
    { name: 'Cmd plus a number', init: { code: 'Digit1', metaKey: true } },
    { name: 'Alt plus a number, which opens a rail panel', init: { code: 'Digit1', altKey: true } },
    { name: 'a held key', init: { code: 'Digit1', repeat: true } }
  ])('ignores $name', ({ init }) => {
    expect(readViewRequest(press(init))).toBeNull()
  })

  it.each(['input', 'textarea', 'select', 'button'])('ignores a number typed in a %s', (tag) => {
    expect(readViewRequest(press({ code: 'Digit2' }, document.createElement(tag)))).toBeNull()
  })
})

describe('saved views storage', () => {
  const view = { x: 10, y: -20, zoom: 0.5 }

  it('round-trips the views through their stored text', () => {
    const views = withSavedView({}, '2', view)

    expect(parseSavedViews(JSON.stringify(views))).toEqual({ 2: view })
  })

  it('replaces one slot and keeps the others', () => {
    const views = withSavedView(withSavedView({}, '1', view), '2', { ...view, zoom: 2 })

    expect(withSavedView(views, '1', { ...view, zoom: 1 })).toEqual({
      1: { ...view, zoom: 1 },
      2: { ...view, zoom: 2 }
    })
  })

  it.each([
    { name: 'nothing stored', raw: null },
    { name: 'text that is not JSON', raw: '{oops' },
    { name: 'a list', raw: '[1,2]' },
    { name: 'a slot that is not a number key', raw: JSON.stringify({ 0: view, a: view }) },
    { name: 'a view with a missing part', raw: JSON.stringify({ 1: { x: 1, y: 2 } }) },
    {
      name: 'a view with text for a number',
      raw: JSON.stringify({ 1: { x: '1', y: 2, zoom: 1 } })
    },
    { name: 'a view with no zoom', raw: JSON.stringify({ 1: { x: 1, y: 2, zoom: 0 } }) }
  ])('reads $name as no views', ({ raw }) => {
    expect(parseSavedViews(raw)).toEqual({})
  })
})
