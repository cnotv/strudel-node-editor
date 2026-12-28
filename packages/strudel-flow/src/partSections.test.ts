import { describe, expect, it } from 'vitest'
import { generateStrudelFlowPartPattern, groupStrudelFlowPartSections } from './partSections'
import type { StrudelFlowNode, StrudelFlowNodeData } from './types'

const node = (id: string, data: StrudelFlowNodeData): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x: 0, y: 0 },
  data
})

const bass = [
  node('code', { kind: 'code', code: 'chords' }),
  node('root', { kind: 'effect', calls: [{ method: 'rootNotes', argument: '1' }] }),
  node('octave', { kind: 'effect', calls: [{ method: 'note', argument: '2' }] }),
  node('struct', { kind: 'struct', argument: '"[~ x x x]*4"' }),
  node('voice', { kind: 'voice', sound: 'sawtooth' }),
  node('filter', { kind: 'machine', machineId: 'filter', values: { cutoff: 1500, resonance: 8 } })
]

describe('groupStrudelFlowPartSections', () => {
  it('folds the effects after a source into its Notes section and names the rest by what they do', () => {
    // Act
    const sections = groupStrudelFlowPartSections(bass)

    // Assert
    expect(
      sections.map((section) => [section.kind, section.title, section.members.length])
    ).toEqual([
      ['notes', 'Notes', 3],
      ['rhythm', 'Rhythm', 1],
      ['voice', 'Voice', 1],
      ['machine', 'Filter', 1]
    ])
  })
})

describe('generateStrudelFlowPartPattern', () => {
  it('writes the code the part makes by chaining its nodes in order', () => {
    // Act
    const pattern = generateStrudelFlowPartPattern(bass)

    // Assert
    expect(pattern).toBe(
      '(chords).rootNotes(1).note(2).struct("[~ x x x]*4").sound("sawtooth").lpf(1500).lpq(8)'
    )
  })
})
