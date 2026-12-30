import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DiagnosticsBar from './DiagnosticsBar.vue'

const diagnostic = { from: 3, to: 4, line: 2, message: 'Syntax error' }

describe('DiagnosticsBar', () => {
  it('is absent while nothing is wrong', () => {
    // Act
    const wrapper = mount(DiagnosticsBar, { props: { diagnostics: [], evaluationError: '' } })

    // Assert
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('names the line and jumps to the problem', async () => {
    // Arrange
    const wrapper = mount(DiagnosticsBar, {
      props: { diagnostics: [diagnostic], evaluationError: '' }
    })

    // Act
    await wrapper.get('button:not(:last-child)').trigger('click')

    // Assert
    expect(wrapper.get('[role="alert"]').text()).toContain('Line 2')
    expect(wrapper.emitted('goto')).toEqual([[diagnostic]])
  })

  it('offers Fix with AI for a run error that has no line, without a Go to line', async () => {
    // Arrange
    const wrapper = mount(DiagnosticsBar, {
      props: { diagnostics: [], evaluationError: 'x is not defined' }
    })

    // Act
    await wrapper.get('button').trigger('click')

    // Assert
    expect(wrapper.text()).not.toContain('Go to line')
    expect(wrapper.emitted('fix')).toHaveLength(1)
  })
})
