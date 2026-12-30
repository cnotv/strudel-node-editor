import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ExportTab from './ExportTab.vue'
import { Select } from '../../components/ui/select'

const mountExportTab = async (repetitionCycles: number | null) => {
  const wrapper = mount(ExportTab, {
    props: { status: 'idle', errorMessage: '', repetitionCycles, cyclesPerSecond: 0.5 }
  })
  await wrapper.find('.accordion__trigger').trigger('click')
  return wrapper
}

const pickFormat = async (
  wrapper: Awaited<ReturnType<typeof mountExportTab>>,
  format: string
): Promise<void> => {
  wrapper.findComponent(Select).vm.$emit('update:modelValue', format)
  await wrapper.vm.$nextTick()
}

const readCycleCount = (wrapper: Awaited<ReturnType<typeof mountExportTab>>): string =>
  (wrapper.findAll('input[type="number"]')[1]!.element as HTMLInputElement).value

describe('ExportTab cycle count', () => {
  it('fills in the length of the whole song once it is measured', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    await pickFormat(wrapper, 'wav')

    // Act
    await wrapper.setProps({ repetitionCycles: 20 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('20')
  })

  it('keeps a pattern that repeats inside a bar, such as the coin, at one cycle', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    await pickFormat(wrapper, 'wav')

    // Act
    await wrapper.setProps({ repetitionCycles: 0.5 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('1')
  })

  it('uses a length measured before the tab opened', async () => {
    // Act
    const wrapper = await mountExportTab(12)
    await pickFormat(wrapper, 'wav')

    // Assert
    expect(readCycleCount(wrapper)).toBe('12')
  })

  it('keeps a cycle count typed by hand when the song is measured again', async () => {
    // Arrange
    const wrapper = await mountExportTab(8)
    await pickFormat(wrapper, 'wav')
    await wrapper.findAll('input[type="number"]')[1]!.setValue('3')

    // Act
    await wrapper.setProps({ repetitionCycles: 20 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('3')
  })

  it('goes back to the whole song when another format is picked', async () => {
    // Arrange
    const wrapper = await mountExportTab(20)
    await pickFormat(wrapper, 'wav')
    await wrapper.findAll('input[type="number"]')[1]!.setValue('3')

    // Act
    await pickFormat(wrapper, 'mp3')

    // Assert
    expect(readCycleCount(wrapper)).toBe('20')
  })

  it('follows the new song once the code changes and it is measured again', async () => {
    // Arrange
    const wrapper = await mountExportTab(20)
    await pickFormat(wrapper, 'wav')
    await wrapper.findAll('input[type="number"]')[1]!.setValue('3')

    // Act
    await wrapper.setProps({ repetitionCycles: null })
    await wrapper.setProps({ repetitionCycles: 96 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('96')
  })

  it('sets a single repetition, even a fraction of a cycle, when asked', async () => {
    // Arrange
    const wrapper = await mountExportTab(0.5)
    await pickFormat(wrapper, 'wav')
    const repetitionButton = wrapper
      .findAll('button')
      .find((button) => button.text() === 'One repetition')!

    // Act
    await repetitionButton.trigger('click')

    // Assert
    expect(readCycleCount(wrapper)).toBe('0.5')
    expect(wrapper.emitted('measureRepetition')).toHaveLength(1)
  })
})

describe('ExportTab save button', () => {
  const findSave = (wrapper: Awaited<ReturnType<typeof mountExportTab>>) =>
    wrapper.find('button[type="submit"]')

  it('saves in this browser by default, and clears the message when the name changes', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    await wrapper.find('input').setValue('My song')

    // Act
    await wrapper.find('form').trigger('submit')

    // Assert
    expect(findSave(wrapper).attributes('aria-label')).toBe('Save pattern')
    expect(wrapper.emitted('save')).toEqual([['My song']])
    expect(wrapper.text()).toContain('Saved "My song" in this browser.')
    await wrapper.find('input').setValue('Other')
    expect(wrapper.text()).not.toContain('Saved')
  })

  it('drops the saved message once another format is picked', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    await wrapper.find('input').setValue('My song')
    await wrapper.find('form').trigger('submit')

    // Act
    await pickFormat(wrapper, 'strudel')

    // Assert
    expect(wrapper.text()).not.toContain('Saved')
  })

  it('offers the code as a Strudel file, with no cycle range to set', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)

    // Act
    await pickFormat(wrapper, 'strudel')
    await wrapper.find('form').trigger('submit')

    // Assert
    expect(findSave(wrapper).attributes('aria-label')).toBe('Export to Strudel')
    expect(wrapper.emitted('export')?.[0]).toEqual([expect.objectContaining({ format: 'strudel' })])
    expect(wrapper.text()).not.toContain('Cycles')
  })

  it('exports MP3 with a cycle range and a sample rate to set', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)

    // Act
    await pickFormat(wrapper, 'mp3')
    await wrapper.find('form').trigger('submit')

    // Assert
    expect(findSave(wrapper).attributes('aria-label')).toBe('Export to MP3')
    expect(wrapper.emitted('export')?.[0]).toEqual([expect.objectContaining({ format: 'mp3' })])
    expect(wrapper.text()).toContain('Sample rate')
  })

  it('spins a loader on the button and beside the status while a file renders', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    await pickFormat(wrapper, 'mp3')

    // Act
    await wrapper.setProps({ status: 'rendering' })

    // Assert
    expect(findSave(wrapper).find('.strudel-export__spinner').exists()).toBe(true)
    expect(wrapper.find('[role="status"] .strudel-export__spinner').exists()).toBe(true)
  })

  it('shows no loader while nothing renders', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)

    // Act
    await pickFormat(wrapper, 'mp3')

    // Assert
    expect(wrapper.find('.strudel-export__spinner').exists()).toBe(false)
  })
})

describe('ExportTab progress', () => {
  afterEach(() => vi.useRealTimers())

  it('tells the length and size of a WAV before it renders', async () => {
    // Arrange
    const wrapper = await mountExportTab(4)

    // Act
    await pickFormat(wrapper, 'wav')

    // Assert
    expect(wrapper.text()).toContain('This export: 0:08 of music, about 1.5 MB')
  })

  it('gives a MIDI file a length but no size, which depends on the notes', async () => {
    // Arrange
    const wrapper = await mountExportTab(4)

    // Act
    await pickFormat(wrapper, 'midi')

    // Assert
    expect(wrapper.text()).toContain('This export: 0:08 of music.')
  })

  it('shows what is rendering, the time so far and a Cancel while it renders', async () => {
    // Arrange
    vi.useFakeTimers()
    const wrapper = await mountExportTab(4)
    await pickFormat(wrapper, 'wav')

    // Act
    await wrapper.setProps({ status: 'rendering' })
    vi.advanceTimersByTime(7000)
    await wrapper.vm.$nextTick()

    // Assert
    expect(wrapper.get('[role="status"]').text()).toContain('Rendering WAV, 0:07 so far')
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuetext')).toContain('not known')
  })

  it('asks to cancel from the Cancel button', async () => {
    // Arrange
    const wrapper = await mountExportTab(4)
    await pickFormat(wrapper, 'wav')
    await wrapper.setProps({ status: 'rendering' })

    // Act
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Cancel')
      ?.trigger('click')

    // Assert
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('starts the count again for the next render', async () => {
    // Arrange
    vi.useFakeTimers()
    const wrapper = await mountExportTab(4)
    await pickFormat(wrapper, 'wav')
    await wrapper.setProps({ status: 'rendering' })
    vi.advanceTimersByTime(5000)
    await wrapper.setProps({ status: 'done' })

    // Act
    await wrapper.setProps({ status: 'rendering' })

    // Assert
    expect(wrapper.get('[role="status"]').text()).toContain('0:00 so far')
  })
})
