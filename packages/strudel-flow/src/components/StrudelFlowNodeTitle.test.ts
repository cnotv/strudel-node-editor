import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StrudelFlowNodeTitle from './StrudelFlowNodeTitle.vue'

const mountTitle = (isRenamable = true) =>
  mount(StrudelFlowNodeTitle, { props: { title: 'Beats', isRenamable }, attachTo: document.body })

describe('StrudelFlowNodeTitle', () => {
  it('turns into a field on double-click and emits the typed name on Enter', async () => {
    const wrapper = mountTitle()

    await wrapper.find('h3').trigger('dblclick')
    const field = wrapper.find('input')
    await field.setValue('Kick part')
    await field.trigger('keydown.enter')

    expect(wrapper.emitted('rename')).toEqual([['Kick part']])
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('keeps the name when the field loses focus', async () => {
    const wrapper = mountTitle()

    await wrapper.find('h3').trigger('dblclick')
    await wrapper.find('input').setValue('Bass')
    await wrapper.find('input').trigger('blur')

    expect(wrapper.emitted('rename')).toEqual([['Bass']])
  })

  it('cancels on Escape without emitting, even after the field blurs', async () => {
    const wrapper = mountTitle()

    await wrapper.find('h3').trigger('dblclick')
    await wrapper.find('input').setValue('Ignored')
    await wrapper.find('input').trigger('keydown.escape')

    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(wrapper.find('h3').text()).toBe('Beats')
  })

  it('does not edit a title that cannot be renamed', async () => {
    const wrapper = mountTitle(false)

    await wrapper.find('h3').trigger('dblclick')

    expect(wrapper.find('input').exists()).toBe(false)
  })
})
