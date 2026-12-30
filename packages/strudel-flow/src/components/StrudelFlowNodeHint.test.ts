import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StrudelFlowNodeHint from './StrudelFlowNodeHint.vue'

describe('StrudelFlowNodeHint', () => {
  it('shows the description and the code the node writes', () => {
    const wrapper = mount(StrudelFlowNodeHint, {
      props: { description: 'Drum tracks on a step grid.', code: 's("bd*4")' }
    })

    expect(wrapper.get('[role="note"]').text()).toContain('Drum tracks on a step grid.')
    expect(wrapper.get('pre').text()).toBe('s("bd*4")')
  })
})
