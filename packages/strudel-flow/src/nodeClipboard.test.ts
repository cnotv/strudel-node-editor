import { describe, expect, it } from 'vitest'
import { PASTE_OFFSET, pasteSnapshot, readSelectionSnapshot } from './nodeClipboard'
import type { StrudelFlowGraph, StrudelFlowNode } from './types'

const slow = (id: string, x: number): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x, y: 10 },
  data: { kind: 'slow', amount: 2 }
})

const graph: StrudelFlowGraph = {
  nodes: [slow('slow-1', 0), slow('slow-2', 100), slow('slow-3', 200)],
  edges: [
    { id: 'slow-1-slow-2', source: 'slow-1', target: 'slow-2' },
    { id: 'slow-2-slow-3', source: 'slow-2', target: 'slow-3' }
  ]
}

describe('readSelectionSnapshot', () => {
  it('keeps the selected nodes and only the cables between them', () => {
    const snapshot = readSelectionSnapshot(graph, ['slow-1', 'slow-2'])

    expect(snapshot.nodes.map((node) => node.id)).toEqual(['slow-1', 'slow-2'])
    expect(snapshot.edges.map((edge) => edge.id)).toEqual(['slow-1-slow-2'])
  })

  it('is empty when nothing selected is in the graph', () => {
    expect(readSelectionSnapshot(graph, ['gone'])).toEqual({ nodes: [], edges: [] })
  })
})

describe('pasteSnapshot', () => {
  const snapshot = readSelectionSnapshot(graph, ['slow-1', 'slow-2'])

  it('adds copies with fresh ids and shifted positions, leaving the originals', () => {
    const pasted = pasteSnapshot(graph, snapshot, 0)

    expect(pasted.newNodeIds).toEqual(['slow-4', 'slow-5'])
    expect(pasted.nodes).toHaveLength(5)
    expect(pasted.nodes.find((node) => node.id === 'slow-4')?.position).toEqual({
      x: PASTE_OFFSET,
      y: 10 + PASTE_OFFSET
    })
    expect(pasted.nodes.find((node) => node.id === 'slow-1')?.position).toEqual({ x: 0, y: 10 })
  })

  it('rebuilds the cables between the copies, not to the originals', () => {
    const pasted = pasteSnapshot(graph, snapshot, 0)

    expect(pasted.edges.map(({ source, target }) => [source, target])).toEqual([
      ['slow-1', 'slow-2'],
      ['slow-2', 'slow-3'],
      ['slow-4', 'slow-5']
    ])
  })

  it('steps further each time the same snapshot is pasted', () => {
    const second = pasteSnapshot(graph, snapshot, 1)

    expect(second.nodes.find((node) => node.id === 'slow-4')?.position.x).toBe(PASTE_OFFSET * 2)
  })

  it('pastes a copy of one node with no cables', () => {
    const one = readSelectionSnapshot(graph, ['slow-3'])

    const pasted = pasteSnapshot(graph, one, 0)

    expect(pasted.edges).toEqual(graph.edges)
    expect(pasted.newNodeIds).toEqual(['slow-4'])
  })

  it('pastes nothing from an empty snapshot', () => {
    expect(pasteSnapshot(graph, { nodes: [], edges: [] }, 0).nodes).toEqual(graph.nodes)
  })
})
