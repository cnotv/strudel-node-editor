import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ConsoleTab from './ConsoleTab.vue'
import type { StrudelLogEntry } from '../types'

const logEntries: StrudelLogEntry[] = [
  { id: 1, message: 'Sound loaded: bd', level: 'info' },
  { id: 2, message: 'Slow pattern', level: 'warn' },
  { id: 3, message: 'Line 4: missing parenthesis', level: 'error' }
]

const shownMessages = (wrapper: ReturnType<typeof mount>): string[] =>
  wrapper.findAll('.strudel-console__line').map((line) => line.text())

describe('ConsoleTab', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows every line and a count on each level chip', () => {
    // Act
    const wrapper = mount(ConsoleTab, { props: { logEntries } })

    // Assert
    expect(shownMessages(wrapper)).toHaveLength(3)
    expect(wrapper.findAll('.strudel-console__level').map((chip) => chip.text())).toEqual([
      'Info 1',
      'Warn 1',
      'Error 1'
    ])
  })

  it('hides a level when its chip is switched off and shows it again on the next press', async () => {
    // Arrange
    const wrapper = mount(ConsoleTab, { props: { logEntries } })
    const errorChip = wrapper.get('.strudel-console__level--error')

    // Act
    await errorChip.trigger('click')
    const whileOff = shownMessages(wrapper)
    const pressedWhileOff = errorChip.attributes('aria-pressed')
    await errorChip.trigger('click')

    // Assert
    expect(whileOff).toEqual(['Sound loaded: bd', 'Slow pattern'])
    expect(pressedWhileOff).toBe('false')
    expect(shownMessages(wrapper)).toHaveLength(3)
  })

  it('narrows the lines to the search text', async () => {
    // Arrange
    const wrapper = mount(ConsoleTab, { props: { logEntries } })

    // Act
    await wrapper.get('input[aria-label="Search the console"]').setValue('paren')

    // Assert
    expect(shownMessages(wrapper)).toEqual(['Line 4: missing parenthesis'])
  })

  it('says so when the filter hides every line', async () => {
    // Arrange
    const wrapper = mount(ConsoleTab, { props: { logEntries } })

    // Act
    await wrapper.get('input[aria-label="Search the console"]').setValue('nothing like this')

    // Assert
    expect(wrapper.text()).toContain('No lines match the filter.')
  })

  it('keeps the first-run hint when nothing was logged', () => {
    // Act
    const wrapper = mount(ConsoleTab, { props: { logEntries: [] } })

    // Assert
    expect(wrapper.text()).toContain('Console output appears here')
  })

  it('copies only the lines on show', async () => {
    // Arrange
    const writeText = vi.fn()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const wrapper = mount(ConsoleTab, { props: { logEntries } })
    await wrapper.get('.strudel-console__level--info').trigger('click')

    // Act
    await wrapper.findAll('.strudel-console__action')[0].trigger('click')

    // Assert
    expect(writeText).toHaveBeenCalledWith('Slow pattern\nLine 4: missing parenthesis')
  })

  it('asks to clear the log from Clear', async () => {
    // Arrange
    const wrapper = mount(ConsoleTab, { props: { logEntries } })

    // Act
    await wrapper.get('.strudel-console__clear').trigger('click')

    // Assert
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })
})
