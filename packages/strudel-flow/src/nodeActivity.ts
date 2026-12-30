import type { StrudelFlowActivityState } from './types'

/**
 * What a node's activity light shows: lit while one of its notes sounds, hollow while the node is
 * muted, and dim otherwise. A muted node never counts as active, even if the playhead is on it.
 * @param isPlaying - true while one of the node's notes sounds
 * @param isMuted - true while the node is silenced
 * @returns the state to draw
 */
export const readNodeActivity = (
  isPlaying: boolean,
  isMuted: boolean
): StrudelFlowActivityState => {
  if (isMuted) {
    return 'muted'
  }
  return isPlaying ? 'active' : 'idle'
}

const ACTIVITY_LABELS: Record<StrudelFlowActivityState, string> = {
  idle: 'Silent',
  active: 'Sounding',
  muted: 'Muted'
}

/**
 * The words that stand for an activity state, for people who cannot see the light.
 * @param state - the state to describe
 * @returns the label
 */
export const describeNodeActivity = (state: StrudelFlowActivityState): string =>
  ACTIVITY_LABELS[state]
