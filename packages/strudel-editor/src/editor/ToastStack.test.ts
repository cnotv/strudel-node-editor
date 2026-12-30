import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ToastStack from './ToastStack.vue'
import { useToasts } from './useToasts'

describe('ToastStack', () => {
  afterEach(() => {
    const { toasts, dismissToast } = useToasts()
    toasts.value.forEach(({ id }) => dismissToast(id))
  })

  it('announces each toast politely', async () => {
    // Arrange
    const wrapper = mount(ToastStack)

    // Act
    useToasts().showToast({ message: 'Saved Late fusion' })
    await wrapper.vm.$nextTick()

    // Assert
    expect(wrapper.attributes('aria-live')).toBe('polite')
    expect(wrapper.text()).toContain('Saved Late fusion')
  })

  it('shows a button only on a toast that has an action', async () => {
    // Arrange
    const wrapper = mount(ToastStack)

    // Act
    useToasts().showToast({ message: 'Export finished' })
    useToasts().showToast({ message: 'Saved', actionLabel: 'Undo', onAction: vi.fn() })
    await wrapper.vm.$nextTick()

    // Assert
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(wrapper.get('button').text()).toBe('Undo')
  })

  it('runs the action and removes the toast when its button is pressed', async () => {
    // Arrange
    const wrapper = mount(ToastStack)
    const onAction = vi.fn()
    useToasts().showToast({ message: 'Saved', actionLabel: 'Undo', onAction })
    await wrapper.vm.$nextTick()

    // Act
    await wrapper.get('button').trigger('click')

    // Assert
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).not.toContain('Saved')
  })
})
