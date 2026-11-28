import { describe, expect, it } from 'vitest'
import { compileStrudelFlow } from '@webgamekit/strudel-flow'
import type { StrudelFlowNode, StrudelFlowNodeData } from '@webgamekit/strudel-flow'
import { attachLaneControls } from './laneControls'
import type { StrudelTimelineLane } from '../types'

const samples = (id: string, pattern: string, muted = false): StrudelFlowNode =>
  ({
    id,
    type: 'strudel',
    position: { x: 0, y: 0 },
    data: { kind: 'samples', pattern, ...(muted ? { muted } : {}) } as StrudelFlowNodeData
  }) as StrudelFlowNode

const compile = (nodes: StrudelFlowNode[]): string =>
  compileStrudelFlow({ nodes, edges: [], beatsPerMinute: 120, beatsPerCycle: 4, setup: '' }).code

const laneOf = (code: string, pattern: string, name: string): StrudelTimelineLane => {
  const from = code.indexOf(pattern)
  return {
    name,
    sound: name,
    notes: [],
    sourceRanges: [{ from, to: from + pattern.length }]
  }
}

describe('attachLaneControls', () => {
  it('names the instrument behind each lane and whether it is muted or soloed', () => {
    // Arrange
    const nodes = [samples('a', 'bd sd'), samples('b', 'hh*4', true)]
    const code = compile(nodes)
    const lanes = [laneOf(code, 'bd sd', 'bd')]

    // Act
    const [lane] = attachLaneControls(lanes, code, nodes, [])

    // Assert
    expect(lane).toMatchObject({ nodeId: 'a', isMuted: false, isSoloed: true })
  })

  it('keeps a row for a muted instrument whose lane is no longer measured', () => {
    // Arrange
    const nodes = [samples('a', 'bd sd'), samples('b', 'hh*4', true)]
    const code = compile(nodes)
    const lanes = [laneOf(code, 'bd sd', 'bd')]

    // Act
    const rows = attachLaneControls(lanes, code, nodes, [])

    // Assert
    expect(rows).toHaveLength(2)
    expect(rows[1]).toMatchObject({ nodeId: 'b', isMuted: true, notes: [] })
  })

  it('leaves a lane no node owns without controls', () => {
    // Arrange
    const lanes = [laneOf('$: note("c")', 'c', 'c')]

    // Act
    const [lane] = attachLaneControls(lanes, '$: note("c")', [], [])

    // Assert
    expect(lane.nodeId).toBeUndefined()
  })
})
