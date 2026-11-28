import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StrudelFlowMuteSolo from './StrudelFlowMuteSolo.vue'

const mountButtons = (props: Partial<InstanceType<typeof StrudelFlowMuteSolo>['$props']> = {}) =>
  mount(StrudelFlowMuteSolo, {
    props: {
      title: 'Pad',
      isMuted: false,
      isSoloed: false,
      canMute: true,
      canSolo: true,
      buttonClass: 'host-button',
      ...props
    }
  })

describe('StrudelFlowMuteSolo', () => {
  it.each([
    ['audible', { isMuted: false }, 'Mute Pad', 'false'],
    ['muted', { isMuted: true }, 'Unmute Pad', 'true']
  ])('labels the mute button of an %s instrument', (_name, props, label, pressed) => {
    // Arrange
    const wrapper = mountButtons(props)

    // Act
    const button = wrapper.get(`[aria-label="${label}"]`)

    // Assert
    expect(button.attributes('aria-pressed')).toBe(pressed)
    expect(button.classes()).toContain('host-button')
  })

  it.each([
    ['plain', { isSoloed: false }, 'Solo Pad'],
    ['soloed', { isSoloed: true }, 'End solo of Pad']
  ])('labels the solo button of a %s instrument', (_name, props, label) => {
    // Arrange / Act
    const wrapper = mountButtons(props)

    // Assert
    expect(wrapper.find(`[aria-label="${label}"]`).exists()).toBe(true)
  })

  it('emits mute and solo when their buttons are pressed', async () => {
    // Arrange
    const wrapper = mountButtons()

    // Act
    await wrapper.get('[aria-label="Mute Pad"]').trigger('click')
    await wrapper.get('[aria-label="Solo Pad"]').trigger('click')

    // Assert
    expect(wrapper.emitted('mute')).toHaveLength(1)
    expect(wrapper.emitted('solo')).toHaveLength(1)
  })

  it('leaves out the buttons the instrument cannot use', () => {
    // Arrange / Act
    const wrapper = mountButtons({ canMute: false, canSolo: false })

    // Assert
    expect(wrapper.findAll('button')).toHaveLength(0)
  })
})
