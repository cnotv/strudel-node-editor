import { describe, expect, it } from 'vitest'
import { readStrudelFlowGraphProblems } from './graphProblems'
import { createStrudelFlowNodeData } from './nodeDefaults'
import type { StrudelFlowEdge, StrudelFlowNode } from './types'

const node = (id: string, kind: 'beats' | 'pad' | 'effect' | 'stack'): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x: 0, y: 0 },
  data:
    kind === 'effect' || kind === 'stack'
      ? { kind: 'function', name: kind === 'stack' ? 'stack' : 'lpf', args: ['800'] }
      : createStrudelFlowNodeData(kind)
})

const cable = (id: string, source: string, target: string): StrudelFlowEdge => ({
  id,
  source,
  target
})

describe('readStrudelFlowGraphProblems', () => {
  it('reports nothing for an instrument feeding an effect', () => {
    const problems = readStrudelFlowGraphProblems(
      [node('beats-1', 'beats'), node('fx-1', 'effect')],
      [cable('c1', 'beats-1', 'fx-1')]
    )

    expect(problems).toEqual({ nodes: {}, cables: {} })
  })

  it('marks the cable and the instrument when an effect feeds an instrument', () => {
    const problems = readStrudelFlowGraphProblems(
      [node('fx-1', 'effect'), node('beats-1', 'beats')],
      [cable('c1', 'fx-1', 'beats-1')]
    )

    expect(problems.cables.c1).toMatch(/cannot take an input/)
    expect(problems.nodes['beats-1']).toMatch(/instruments only play/)
  })

  it('marks every node in a loop and no node outside it', () => {
    const problems = readStrudelFlowGraphProblems(
      [node('beats-1', 'beats'), node('fx-1', 'effect'), node('fx-2', 'effect')],
      [cable('c1', 'beats-1', 'fx-1'), cable('c2', 'fx-1', 'fx-2'), cable('c3', 'fx-2', 'fx-1')]
    )

    expect(Object.keys(problems.nodes).toSorted()).toEqual(['beats-1', 'fx-1', 'fx-2'])
    expect(problems.nodes['fx-1']).toMatch(/loop/)
  })

  it('marks a combiner that nothing feeds', () => {
    const problems = readStrudelFlowGraphProblems(
      [node('stack-1', 'stack'), node('beats-1', 'beats')],
      []
    )

    expect(problems.nodes['stack-1']).toMatch(/Nothing feeds/)
    expect(problems.nodes['beats-1']).toBeUndefined()
  })
})
