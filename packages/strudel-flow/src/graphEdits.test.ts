import { describe, expect, it } from 'vitest'
import { appendStrudelFlowNodeAfter, insertStrudelFlowNodeIntoCable } from './graphEdits'
import { createStrudelFlowNodeData } from './nodeDefaults'
import type { StrudelFlowGraph, StrudelFlowNode } from './types'

const beatsNode: StrudelFlowNode = {
  id: 'beats-1',
  type: 'strudel',
  position: { x: 0, y: 0 },
  data: createStrudelFlowNodeData('beats')
}

const slowNode: StrudelFlowNode = {
  id: 'slow-1',
  type: 'strudel',
  position: { x: 0, y: 0 },
  data: { kind: 'slow', amount: 2 }
}

const graph: StrudelFlowGraph = {
  nodes: [beatsNode, slowNode],
  edges: [{ id: 'beats-1-slow-1', source: 'beats-1', target: 'slow-1' }]
}

describe('insertStrudelFlowNodeIntoCable', () => {
  it('replaces the cable with a cable into the node and a cable out of it', () => {
    const result = insertStrudelFlowNodeIntoCable(graph, 'beats-1-slow-1', 'slow')

    const inserted = result.nodes.at(-1)
    expect(inserted?.id).toBe('slow-2')
    expect(result.edges.map(({ source, target }) => [source, target])).toEqual([
      ['beats-1', 'slow-2'],
      ['slow-2', 'slow-1']
    ])
  })

  it('leaves the other cables alone', () => {
    const withOther: StrudelFlowGraph = {
      ...graph,
      edges: [...graph.edges, { id: 'x-y', source: 'x', target: 'y' }]
    }

    const result = insertStrudelFlowNodeIntoCable(withOther, 'beats-1-slow-1', 'slow')

    expect(result.edges).toContainEqual({ id: 'x-y', source: 'x', target: 'y' })
    expect(result.edges).toHaveLength(3)
  })

  it('does nothing for a cable that is not in the graph', () => {
    expect(insertStrudelFlowNodeIntoCable(graph, 'nope', 'slow')).toBe(graph)
  })
})

describe('appendStrudelFlowNodeAfter', () => {
  it('adds the node and the cable from its source', () => {
    const result = appendStrudelFlowNodeAfter(graph, 'slow-1', 'slow')

    expect(result.nodes.at(-1)?.id).toBe('slow-2')
    expect(result.edges).toContainEqual({ id: 'slow-1-slow-2', source: 'slow-1', target: 'slow-2' })
  })

  it('still adds the node when the cable is not allowed', () => {
    const result = appendStrudelFlowNodeAfter(graph, 'slow-1', 'beats')

    expect(result.nodes.at(-1)?.id).toBe('beats-2')
    expect(result.edges).toEqual(graph.edges)
  })
})
