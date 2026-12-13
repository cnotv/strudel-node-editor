import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ExportTab from './ExportTab.vue'

const mountExportTab = async (repetitionCycles: number | null) => {
  const wrapper = mount(ExportTab, {
    props: { status: 'idle', errorMessage: '', repetitionCycles }
  })
  await wrapper
    .findAll('.accordion__trigger')
    .find((trigger) => trigger.text() === 'Advanced')!
    .trigger('click')
  return wrapper
}

const readCycleCount = (wrapper: Awaited<ReturnType<typeof mountExportTab>>): string =>
  (wrapper.findAll('input[type="number"]')[1]!.element as HTMLInputElement).value

describe('ExportTab cycle count', () => {
  it('fills in the length of the whole song once it is measured', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)

    // Act
    await wrapper.setProps({ repetitionCycles: 20 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('20')
  })

  it('keeps a pattern that repeats inside a bar, such as the coin, at one cycle', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)

    // Act
    await wrapper.setProps({ repetitionCycles: 0.5 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('1')
  })

  it('uses a length measured before the tab opened', async () => {
    // Act
    const wrapper = await mountExportTab(12)

    // Assert
    expect(readCycleCount(wrapper)).toBe('12')
  })

  it('keeps a cycle count typed by hand when the song is measured again', async () => {
    // Arrange
    const wrapper = await mountExportTab(8)
    await wrapper.findAll('input[type="number"]')[1]!.setValue('3')

    // Act
    await wrapper.setProps({ repetitionCycles: 20 })

    // Assert
    expect(readCycleCount(wrapper)).toBe('3')
  })

  it('sets a single repetition, even a fraction of a cycle, when asked', async () => {
    // Arrange
    const wrapper = await mountExportTab(0.5)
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

describe('ExportTab save feedback', () => {
  const findSave = (wrapper: Awaited<ReturnType<typeof mountExportTab>>) =>
    wrapper.findAll('button').find((button) => button.text() === 'Save pattern')!

  it('says the pattern was saved, and clears it when the name changes', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    await wrapper.find('input').setValue('My song')

    // Act
    await findSave(wrapper).trigger('click')

    // Assert
    expect(wrapper.emitted('save')).toEqual([['My song']])
    expect(wrapper.text()).toContain('Saved "My song" in this browser.')
    await wrapper.find('input').setValue('Other')
    expect(wrapper.text()).not.toContain('Saved')
  })

  it('offers the code as a Strudel file, with no cycle range to set', async () => {
    // Arrange
    const wrapper = await mountExportTab(null)
    const clickButton = (label: string) =>
      wrapper
        .findAll('button')
        .find((button) => button.text() === label)!
        .trigger('click')

    // Act
    await clickButton('Strudel')
    await clickButton('Export to Strudel')

    // Assert
    expect(wrapper.emitted('export')?.[0]).toEqual([expect.objectContaining({ format: 'strudel' })])
    expect(wrapper.text()).not.toContain('Advanced')
  })
})
