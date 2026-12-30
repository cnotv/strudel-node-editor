import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { registerPaletteCommands, usePaletteRegistry } from '../commandPalette/usePaletteRegistry'
import StrudelFlowCommandPalette from './StrudelFlowCommandPalette.vue'

const pressShortcut = async (
  init: Partial<Pick<KeyboardEvent, 'ctrlKey' | 'metaKey'>>
): Promise<void> => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ...init }))
  await nextTick()
}

describe('StrudelFlowCommandPalette', () => {
  afterEach(() => usePaletteRegistry().close())

  it.each([
    { name: 'Ctrl+K', init: { ctrlKey: true } },
    { name: 'Cmd+K', init: { metaKey: true } }
  ])('opens and closes with $name', async ({ init }) => {
    const wrapper = mount(StrudelFlowCommandPalette, { attachTo: document.body })

    await pressShortcut(init)
    const openedCount = wrapper.findAll('[role="dialog"]').length
    await pressShortcut(init)

    expect(openedCount).toBe(1)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignores K without a modifier', async () => {
    const wrapper = mount(StrudelFlowCommandPalette, { attachTo: document.body })

    await pressShortcut({})

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('filters registered commands, moves with the arrows and runs the highlighted one on Enter', async () => {
    const runKick = vi.fn()
    const runBass = vi.fn()
    const dispose = registerPaletteCommands(() => [
      { id: 'kick', title: 'Kick', group: 'Nodes', run: runKick },
      { id: 'bass', title: 'Bass', group: 'Nodes', run: runBass }
    ])
    const wrapper = mount(StrudelFlowCommandPalette, { attachTo: document.body })
    await pressShortcut({ ctrlKey: true })
    const field = wrapper.get('input')

    await field.trigger('keydown', { key: 'ArrowDown' })
    await field.trigger('keydown', { key: 'Enter' })

    expect(runBass).toHaveBeenCalledTimes(1)
    expect(runKick).not.toHaveBeenCalled()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    dispose()
    wrapper.unmount()
  })

  it('narrows the list as the user types and closes on Escape', async () => {
    const dispose = registerPaletteCommands(() => [
      { id: 'kick', title: 'Kick', group: 'Nodes', run: () => undefined },
      { id: 'bass', title: 'Bass', group: 'Nodes', run: () => undefined }
    ])
    const wrapper = mount(StrudelFlowCommandPalette, { attachTo: document.body })
    await pressShortcut({ ctrlKey: true })

    await wrapper.get('input').setValue('bas')
    const titles = wrapper.findAll('[role="option"]').map((option) => option.text())
    await wrapper.get('input').trigger('keydown', { key: 'Escape' })

    expect(titles).toHaveLength(1)
    expect(titles[0]).toContain('Bass')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    dispose()
    wrapper.unmount()
  })
})

describe('StrudelFlowCommandPalette opened with a search', () => {
  afterEach(() => usePaletteRegistry().close())

  it('starts with that text typed and lists only the matches', async () => {
    const dispose = registerPaletteCommands(() => [
      { id: 'add', title: 'Beats', group: 'Add node', run: () => undefined },
      { id: 'jump', title: 'Beats', group: 'Nodes', run: () => undefined }
    ])
    const wrapper = mount(StrudelFlowCommandPalette, { attachTo: document.body })

    usePaletteRegistry().open('add node ')
    await nextTick()
    await nextTick()

    expect(wrapper.get('input').element.value).toBe('add node ')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(1)
    dispose()
    wrapper.unmount()
  })
})

describe('registerPaletteCommands', () => {
  it('removes a surface commands when it is disposed', () => {
    const { commands } = usePaletteRegistry()
    const dispose = registerPaletteCommands(() => [
      { id: 'x', title: 'X', group: 'Test', run: () => undefined }
    ])
    const whileRegistered = commands.value.map((command) => command.id)

    dispose()

    expect(whileRegistered).toContain('x')
    expect(commands.value.map((command) => command.id)).not.toContain('x')
  })
})
