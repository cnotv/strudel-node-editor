import { describe, expect, it } from 'vitest'
import { compileStrudelFlow } from '@webgamekit/strudel-flow'
import type {
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowNodeData
} from '@webgamekit/strudel-flow'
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

  it('keeps the lane a muted instrument had, in its place with its notes', () => {
    // Arrange
    const nodes = [samples('a', 'bd sd', true), samples('b', 'hh*4')]
    const code = compile(nodes)
    const note = { beginCycle: 0, durationCycles: 1, sourceRanges: [] }
    const previous: StrudelTimelineLane[] = [
      { ...laneOf(code, 'bd sd', 'bd'), notes: [note], nodeId: 'a' },
      { ...laneOf(code, 'hh*4', 'hh'), nodeId: 'b' }
    ]
    const lanes = [laneOf(code, 'hh*4', 'hh')]

    // Act
    const rows = attachLaneControls(lanes, code, nodes, [], previous)

    // Assert
    expect(rows.map((row) => row.name)).toEqual(['bd', 'hh'])
    expect(rows[0]).toMatchObject({ nodeId: 'a', isMuted: true, notes: [note] })
  })

  it('ties a lane written in a setup variable to the instrument wired to its voice', () => {
    // Arrange
    const nodes = [
      { ...samples('a', 'bd'), data: { kind: 'notes', pattern: 'c e' } },
      { ...samples('v', ''), data: { kind: 'voice', sound: 'gm_clavinet' } }
    ] as StrudelFlowNode[]
    const edges = [{ id: 'e', source: 'a', target: 'v' }] as StrudelFlowEdge[]
    const lanes: StrudelTimelineLane[] = [
      { name: 'gm_clavinet', sound: 'gm_clavinet', notes: [], sourceRanges: [{ from: 0, to: 1 }] }
    ]

    // Act
    const [lane] = attachLaneControls(lanes, '', nodes, edges)

    // Assert
    expect(lane.nodeId).toBe('a')
  })

  it('leaves a lane no node owns without controls', () => {
    // Arrange
    const lanes = [laneOf('$: note("c")', 'c', 'c')]

    // Act
    const [lane] = attachLaneControls(lanes, '$: note("c")', [], [])

    // Assert
    expect(lane.nodeId).toBeUndefined()
  })

  it('ties a lane to the Beats instrument whose row plays its sound', () => {
    // Arrange
    const kick = {
      id: 'kick',
      type: 'strudel',
      position: { x: 0, y: 0 },
      data: {
        kind: 'beats',
        steps: 1,
        showModifiers: false,
        rows: [{ sound: 'garagekit_kick', steps: [true], modifiers: {} }]
      }
    } as StrudelFlowNode
    const lanes: StrudelTimelineLane[] = [
      { name: 'garagekit_kick', sound: 'garagekit_kick', notes: [], sourceRanges: [] },
      { name: 'garagekit_kick 2', sound: 'garagekit_kick', notes: [], sourceRanges: [] }
    ]

    // Act
    const rows = attachLaneControls(lanes, '', [kick], [])

    // Assert
    expect(rows.map((row) => row.nodeId)).toEqual(['kick', 'kick'])
  })
})
