import { describe, expect, it } from 'vitest'
import { readSignalPath } from './signalPath'

const cable = (source: string, target: string) => ({ id: `${source}-${target}`, source, target })

// drums -> gain -> reverb -> out, with bass -> gain, and an unrelated lead -> delay
const cables = [
  cable('drums', 'gain'),
  cable('bass', 'gain'),
  cable('gain', 'reverb'),
  cable('reverb', 'out'),
  cable('lead', 'delay')
]

describe('readSignalPath', () => {
  it('follows the sound both ways from a node in the middle', () => {
    const path = readSignalPath(['gain'], cables)

    expect([...path.nodeIds].sort()).toEqual(['bass', 'drums', 'gain', 'out', 'reverb'])
    expect([...path.edgeIds].sort()).toEqual([
      'bass-gain',
      'drums-gain',
      'gain-reverb',
      'reverb-out'
    ])
  })

  it('does not climb into a sibling branch from an upstream node', () => {
    const path = readSignalPath(['drums'], cables)

    expect(path.nodeIds).not.toContain('bass')
    expect([...path.nodeIds].sort()).toEqual(['drums', 'gain', 'out', 'reverb'])
    expect(path.edgeIds).not.toContain('bass-gain')
  })

  it('leaves a separate chain out', () => {
    expect(readSignalPath(['gain'], cables).nodeIds).not.toContain('lead')
  })

  it('joins the paths of several selected nodes', () => {
    const path = readSignalPath(['bass', 'lead'], cables)

    expect([...path.nodeIds].sort()).toEqual(['bass', 'delay', 'gain', 'lead', 'out', 'reverb'])
  })

  it('is just the node when it has no cables, and empty for no selection', () => {
    expect(readSignalPath(['lone'], cables)).toEqual({ nodeIds: ['lone'], edgeIds: [] })
    expect(readSignalPath([], cables)).toEqual({ nodeIds: [], edgeIds: [] })
  })

  it('stops on a loop instead of following it forever', () => {
    const loop = [cable('a', 'b'), cable('b', 'a')]

    expect([...readSignalPath(['a'], loop).nodeIds].sort()).toEqual(['a', 'b'])
  })
})
