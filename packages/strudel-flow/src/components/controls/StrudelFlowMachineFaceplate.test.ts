import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { findBuiltInMachine } from '../../machines/findMachine'
import StrudelFlowMachineFaceplate from './StrudelFlowMachineFaceplate.vue'

const mountFaceplate = (machineId: string, values: Record<string, number>) =>
  mount(StrudelFlowMachineFaceplate, {
    props: { definition: findBuiltInMachine(machineId), values }
  })

describe('StrudelFlowMachineFaceplate', () => {
  it('prints each control label and the Strudel function it writes', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('filter', { cutoff: 1500, resonance: 1 })

    // Assert
    expect(wrapper.text()).toContain('Cutoff')
    expect(wrapper.text()).toContain('lpf')
    expect(wrapper.text()).toContain('Resonance')
    expect(wrapper.text()).toContain('lpq')
  })

  it('engraves the machine name and leaves out a section title that would repeat it', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('delay', { mix: 0.5, time: 0.25, feedback: 0.4 })

    // Assert
    expect(wrapper.text()).toContain('Delay')
    expect(wrapper.text()).not.toContain('Echo')
    expect(wrapper.findAll('input[type="range"]')).toHaveLength(3)
  })

  it('draws the faceplate in the machine finish', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('delay', { mix: 0.5, time: 0.25, feedback: 0.4 })

    // Assert
    expect(wrapper.classes()).toContain('strudel-flow-machine--teal')
  })

  it('reports the control id and an in-range value when a knob moves', async () => {
    // Arrange
    const wrapper = mountFaceplate('delay', { mix: 0.5, time: 0.25, feedback: 0.4 })
    const feedbackKnob = wrapper.get('input[aria-label="Feedback"]')

    // Act
    await feedbackKnob.setValue('1')

    // Assert
    expect(wrapper.emitted('change')).toEqual([['feedback', 1]])
  })

  it('spaces a log knob evenly, so half way on Cutoff is the geometric mean', async () => {
    // Arrange
    const wrapper = mountFaceplate('filter', { cutoff: 1500, resonance: 1 })

    // Act
    await wrapper.get('input[aria-label="Cutoff"]').setValue('0.5')

    // Assert
    expect(wrapper.emitted('change')).toEqual([['cutoff', 632]])
  })

  it('shows the current value as the knob position', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('delay', { mix: 0, time: 0.25, feedback: 1 })
    const positions = wrapper
      .findAll('input[type="range"]')
      .map(({ element }) =>
        element instanceof HTMLInputElement ? Number(element.value) : Number.NaN
      )

    // Assert
    expect(positions).toEqual([0, 0.25, 1])
  })
})
