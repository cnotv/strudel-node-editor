import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TransportControls from './TransportControls.vue'

const mountTransport = (props: Partial<InstanceType<typeof TransportControls>['$props']> = {}) =>
  mount(TransportControls, {
    props: { loopEnabled: true, isPlaying: false, volume: 0, ...props }
  })

describe('TransportControls', () => {
  it('shows a spinner and disables Play while sounds load', () => {
    // Arrange
    const wrapper = mountTransport({ isLoading: true })

    // Act
    const playButton = wrapper.get('[aria-label="Loading sounds"]')

    // Assert
    expect(playButton.attributes('disabled')).toBeDefined()
    expect(playButton.find('.transport__spinner').exists()).toBe(true)
    expect(playButton.attributes('aria-busy')).toBe('true')
  })

  it('shows the Play icon, enabled, when nothing is loading', () => {
    // Arrange
    const wrapper = mountTransport({ isLoading: false })

    // Act
    const playButton = wrapper.get('[aria-label="Play from here"]')

    // Assert
    expect(playButton.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('.transport__spinner').exists()).toBe(false)
  })

  it('asks to stop when the Stop button is pressed', async () => {
    // Arrange
    const wrapper = mountTransport()

    // Act
    await wrapper.get('button[aria-label="Stop and rewind"]').trigger('click')

    // Assert
    expect(wrapper.emitted('stop')).toHaveLength(1)
  })

  it('turns looping off when the loop toggle is pressed', async () => {
    // Arrange
    const wrapper = mountTransport()

    // Act
    await wrapper.get('button[aria-label="Loop on"]').trigger('click')

    // Assert
    expect(wrapper.emitted('update:loopEnabled')).toEqual([[false]])
  })

  it.each([
    ['Previous song', -1],
    ['Next song', 1]
  ])('asks for another song from %s', async (label, step) => {
    // Arrange
    const wrapper = mountTransport({ canSkip: true })

    // Act
    await wrapper.find(`[aria-label="${label}"]`).trigger('click')

    // Assert
    expect(wrapper.emitted('skip')).toEqual([[step]])
  })

  it('offers no other song without a queue to step through', () => {
    // Act
    const wrapper = mountTransport()

    // Assert
    expect(wrapper.find('[aria-label="Previous song"]').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Next song"]').exists()).toBe(false)
  })

  it('keeps Loop and volume in the DOM inside the More group so a phone can open them', () => {
    // Arrange
    const wrapper = mountTransport()

    // Act
    const extras = wrapper.get('#transport-extras')

    // Assert
    expect(extras.find('button[aria-label="Loop on"]').exists()).toBe(true)
    expect(extras.find('[aria-label="Volume"]').exists()).toBe(true)
  })

  it('opens and closes the More group from the More button', async () => {
    // Arrange
    const wrapper = mountTransport()
    const moreButton = wrapper.get('button[aria-controls="transport-extras"]')

    // Act
    await moreButton.trigger('click')
    const openState = [
      moreButton.attributes('aria-expanded'),
      wrapper.get('#transport-extras').attributes('data-open')
    ]
    await moreButton.trigger('click')

    // Assert
    expect(openState).toEqual(['true', 'true'])
    expect(moreButton.attributes('aria-expanded')).toBe('false')
    expect(moreButton.attributes('aria-label')).toBe('More controls')
  })

  it('still changes the loop from inside the open More group', async () => {
    // Arrange
    const wrapper = mountTransport()
    await wrapper.get('button[aria-controls="transport-extras"]').trigger('click')

    // Act
    await wrapper.get('#transport-extras button[aria-label="Loop on"]').trigger('click')

    // Assert
    expect(wrapper.emitted('update:loopEnabled')).toEqual([[false]])
  })
})
