import { describe, expect, it } from 'vitest'
import { describeNodeActivity, readNodeActivity } from './nodeActivity'

describe('readNodeActivity', () => {
  it.each([
    { isPlaying: false, isMuted: false, state: 'idle' },
    { isPlaying: true, isMuted: false, state: 'active' },
    { isPlaying: false, isMuted: true, state: 'muted' },
    { isPlaying: true, isMuted: true, state: 'muted' }
  ])('shows $state for playing $isPlaying and muted $isMuted', ({ isPlaying, isMuted, state }) => {
    expect(readNodeActivity(isPlaying, isMuted)).toBe(state)
  })
})

describe('describeNodeActivity', () => {
  it('names each state in words', () => {
    expect(describeNodeActivity('idle')).toBe('Silent')
    expect(describeNodeActivity('active')).toBe('Sounding')
    expect(describeNodeActivity('muted')).toBe('Muted')
  })
})
