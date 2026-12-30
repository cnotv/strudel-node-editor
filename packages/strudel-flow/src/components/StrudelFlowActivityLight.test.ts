import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StrudelFlowActivityLight from './StrudelFlowActivityLight.vue'

const lightFor = (isPlaying: boolean, isMuted: boolean) =>
  mount(StrudelFlowActivityLight, { props: { isPlaying, isMuted } }).get('span')

describe('StrudelFlowActivityLight', () => {
  it('is lit and says so while a note sounds', () => {
    const light = lightFor(true, false)

    expect(light.classes()).toContain('strudel-flow-activity--active')
    expect(light.attributes('aria-label')).toBe('Sounding')
  })

  it('is dim while the node is silent', () => {
    const light = lightFor(false, false)

    expect(light.classes()).toContain('strudel-flow-activity--idle')
    expect(light.attributes('aria-label')).toBe('Silent')
  })

  it('is hollow while the node is muted, even if the playhead is on it', () => {
    const light = lightFor(true, true)

    expect(light.classes()).toContain('strudel-flow-activity--muted')
    expect(light.attributes('aria-label')).toBe('Muted')
  })
})
