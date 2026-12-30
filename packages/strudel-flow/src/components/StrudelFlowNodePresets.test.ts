import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StrudelFlowNodePresets from './StrudelFlowNodePresets.vue'

const presets = [
  { name: 'Wash', data: { kind: 'slow' as const, amount: 4 } },
  { name: 'Tight', data: { kind: 'slow' as const, amount: 1 } }
]

describe('StrudelFlowNodePresets', () => {
  it('lists the presets and applies the one that is pressed', async () => {
    const wrapper = mount(StrudelFlowNodePresets, { props: { presets } })

    const rows = wrapper.findAll('.strudel-flow-presets__apply')
    await rows[1].trigger('click')

    expect(rows.map((row) => row.text())).toEqual(['Wash', 'Tight'])
    expect(wrapper.emitted('apply')).toEqual([[presets[1]]])
  })

  it('deletes a preset by name', async () => {
    const wrapper = mount(StrudelFlowNodePresets, { props: { presets } })

    await wrapper.find('[aria-label="Delete preset Wash"]').trigger('click')

    expect(wrapper.emitted('remove')).toEqual([['Wash']])
  })

  it('saves the typed name and clears the field', async () => {
    const wrapper = mount(StrudelFlowNodePresets, { props: { presets: [] } })

    await wrapper.find('input').setValue('My sound')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('save')).toEqual([['My sound']])
    expect(wrapper.find('input').element.value).toBe('')
  })

  it('does not save a blank name', async () => {
    const wrapper = mount(StrudelFlowNodePresets, { props: { presets: [] } })

    await wrapper.find('input').setValue('   ')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('shows no list while there are no presets', () => {
    const wrapper = mount(StrudelFlowNodePresets, { props: { presets: [] } })

    expect(wrapper.find('.strudel-flow-presets__list').exists()).toBe(false)
  })
})
