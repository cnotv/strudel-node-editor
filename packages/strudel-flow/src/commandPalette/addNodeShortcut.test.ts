import { describe, expect, it } from 'vitest'
import { shouldOpenAddNodePicker } from './addNodeShortcut'

const pressOn = (tag: string, init: Partial<KeyboardEvent> & { key: string }): boolean => {
  const element = document.createElement(tag)
  document.body.appendChild(element)
  const event = new KeyboardEvent('keydown', { ...init, bubbles: true })
  element.dispatchEvent(event)
  element.remove()
  return shouldOpenAddNodePicker(event)
}

describe('shouldOpenAddNodePicker', () => {
  it.each([
    { name: 'a bare Space on the canvas', tag: 'div', init: { key: ' ' }, expected: true },
    { name: 'a Space in a text field', tag: 'input', init: { key: ' ' }, expected: false },
    { name: 'a Space in a text area', tag: 'textarea', init: { key: ' ' }, expected: false },
    { name: 'a Space on a button', tag: 'button', init: { key: ' ' }, expected: false },
    { name: 'Ctrl+Space', tag: 'div', init: { key: ' ', ctrlKey: true }, expected: false },
    { name: 'another key', tag: 'div', init: { key: 'a' }, expected: false },
    { name: 'a held Space', tag: 'div', init: { key: ' ', repeat: true }, expected: false }
  ])('answers $expected for $name', ({ tag, init, expected }) => {
    expect(pressOn(tag, init)).toBe(expected)
  })
})
