import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { findMachine } from '../../machines/findMachine'
import StrudelFlowMachineFaceplate from './StrudelFlowMachineFaceplate.vue'

const mountFaceplate = (machineId: string, values: Record<string, number>) =>
  mount(StrudelFlowMachineFaceplate, {
    props: { definition: findMachine(machineId), values, name: findMachine(machineId).name }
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

  it('draws a row of step buttons for each sequencer row', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('drum-machine', { tone: 12000, level: 0.5 })

    // Assert
    expect(wrapper.findAll('.strudel-flow-machine__row')).toHaveLength(4)
    expect(wrapper.findAll('.strudel-flow-machine__step')).toHaveLength(64)
    expect(wrapper.find('[aria-label="Kick step 1, bd"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('[aria-label="Kick step 2, off"]').attributes('aria-pressed')).toBe('false')
  })

  it('turns a step on when it is pressed', async () => {
    // Arrange
    const wrapper = mountFaceplate('drum-machine', {})

    // Act
    await wrapper.get('[aria-label="Clap step 1, off"]').trigger('click')

    // Assert
    expect(wrapper.emitted('change')).toEqual([['clap.0', 1]])
  })

  it('cycles a bass step through its low and high note', async () => {
    // Arrange
    const wrapper = mountFaceplate('acid-bass', { 'bass.1': 1 })

    // Act
    await wrapper.get('[aria-label="Bass step 2, c2"]').trigger('click')

    // Assert
    expect(wrapper.emitted('change')).toEqual([['bass.1', 2]])
  })

  it('leaves a filter faceplate without steps', () => {
    expect(mountFaceplate('filter', {}).find('.strudel-flow-machine__steps').exists()).toBe(false)
  })
  it('shows a switch as pressed only while it is on and reports 0 or 1', async () => {
    // Arrange
    const wrapper = mountFaceplate('acid-bass', { accent: 0, slide: 1 })
    const [accentSwitch, slideSwitch] = wrapper.findAll('.strudel-flow-machine__switch')

    // Act
    await accentSwitch?.trigger('click')

    // Assert
    expect(accentSwitch?.attributes('aria-pressed')).toBe('false')
    expect(slideSwitch?.attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('change')).toEqual([['accent', 1]])
  })

  it('names the chosen option on a selector knob', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('poly-synth', { wave: 3 })

    // Assert
    expect(wrapper.text().toLowerCase()).toContain('square')
  })

  it('draws the envelope shape on the Envelope faceplate', () => {
    // Arrange / Act
    const wrapper = mountFaceplate('envelope', {
      attack: 0.1,
      decay: 0.2,
      sustain: 0.5,
      release: 0.3
    })

    // Assert
    expect(wrapper.find('polyline').exists()).toBe(true)
  })
})
