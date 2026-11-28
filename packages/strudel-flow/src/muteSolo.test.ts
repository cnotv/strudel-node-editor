import { describe, expect, it } from 'vitest'
import { compileStrudelFlow } from './compileStrudelFlow'
import {
  findStrudelFlowLaneNodeId,
  planStrudelFlowSoloUpdates,
  toggleStrudelFlowMute
} from './muteSolo'
import type { StrudelFlowEdge, StrudelFlowNode, StrudelFlowNodeData } from './types'

const node = (id: string, data: StrudelFlowNodeData): StrudelFlowNode =>
  ({ id, type: 'strudel', position: { x: 0, y: 0 }, data }) as StrudelFlowNode

const pad = (muted = false): StrudelFlowNodeData =>
  ({ kind: 'pad', ...(muted ? { muted } : {}) }) as StrudelFlowNodeData

describe('toggleStrudelFlowMute', () => {
  it.each([
    ['mutes an audible instrument', pad(), true],
    ['unmutes a muted instrument', pad(true), false]
  ])('%s', (_name, data, expected) => {
    // Arrange / Act
    const toggled = toggleStrudelFlowMute(data)

    // Assert
    expect('muted' in toggled && toggled.muted).toBe(expected)
    expect(toggled.kind).toBe(data.kind)
  })
})

describe('planStrudelFlowSoloUpdates', () => {
  it('returns the new data of every instrument the solo changes', () => {
    // Arrange
    const nodes = [node('a', pad()), node('b', pad())]
    const edges: StrudelFlowEdge[] = []

    // Act
    const updates = planStrudelFlowSoloUpdates(nodes, edges, 'a')

    // Assert
    expect(updates).toHaveLength(1)
    expect(updates[0].nodeId).toBe('b')
    expect(updates[0].data).toMatchObject({ kind: 'pad', muted: true })
  })
})

describe('findStrudelFlowLaneNodeId', () => {
  it('finds the instrument whose code holds the lane notes', () => {
    // Arrange
    const nodes = [
      node('first', { kind: 'samples', pattern: 'bd sd' } as StrudelFlowNodeData),
      node('second', { kind: 'samples', pattern: 'hh*4' } as StrudelFlowNodeData)
    ]
    const { code } = compileStrudelFlow({
      nodes,
      edges: [],
      beatsPerMinute: 120,
      beatsPerCycle: 4,
      setup: ''
    })
    const offset = code.indexOf('hh*4')

    // Act
    const nodeId = findStrudelFlowLaneNodeId(code, nodes, [], [{ from: offset, to: offset + 4 }])

    // Assert
    expect(nodeId).toBe('second')
  })

  it('answers null when no node owns the lane', () => {
    // Arrange / Act
    const nodeId = findStrudelFlowLaneNodeId('$: note("c")', [], [], [{ from: 9, to: 12 }])

    // Assert
    expect(nodeId).toBeNull()
  })
})
