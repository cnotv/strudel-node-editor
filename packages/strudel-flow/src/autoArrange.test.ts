import { describe, expect, it } from 'vitest'
import { arrangeStrudelFlowNodes } from './autoArrange'
import { doStrudelFlowNodesOverlap } from './layout'
import { createStrudelFlowNodeData } from './nodeDefaults'
import type { StrudelFlowEdge, StrudelFlowNode } from './types'

const node = (id: string, x: number, y: number, isEffect = false): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x, y },
  data: isEffect
    ? { kind: 'function', name: 'lpf', args: ['800'] }
    : createStrudelFlowNodeData('beats')
})

const cable = (source: string, target: string): StrudelFlowEdge => ({
  id: `${source}-${target}`,
  source,
  target
})

const positionOf = (nodes: StrudelFlowNode[], id: string) =>
  nodes.find((candidate) => candidate.id === id)?.position

describe('arrangeStrudelFlowNodes', () => {
  const scattered = [
    node('fx-2', 50, 900, true),
    node('beats-1', 700, 10),
    node('fx-1', 20, 400, true)
  ]
  const edges = [cable('beats-1', 'fx-1'), cable('fx-1', 'fx-2')]

  it('lays a chain out left to right in signal order', () => {
    const arranged = arrangeStrudelFlowNodes(scattered, edges)

    const columns = ['beats-1', 'fx-1', 'fx-2'].map((id) => positionOf(arranged, id)?.x ?? 0)
    expect(columns[0]).toBeLessThan(columns[1])
    expect(columns[1]).toBeLessThan(columns[2])
  })

  it('stacks separate chains one under the other without overlap', () => {
    const second = [node('beats-2', 5, 5), node('fx-3', 6, 6, true)]
    const arranged = arrangeStrudelFlowNodes(
      [...scattered, ...second],
      [...edges, cable('beats-2', 'fx-3')]
    )

    expect(
      arranged.every((left) =>
        arranged.every((right) => left.id === right.id || !doStrudelFlowNodesOverlap(left, right))
      )
    ).toBe(true)
    expect(positionOf(arranged, 'beats-2')?.y).toBeLessThan(positionOf(arranged, 'beats-1')?.y ?? 0)
  })

  it('puts two instruments feeding nothing in the same column, stacked', () => {
    const arranged = arrangeStrudelFlowNodes([node('a', 0, 300), node('b', 0, 0)], [])

    expect(positionOf(arranged, 'a')?.x).toBe(positionOf(arranged, 'b')?.x)
    expect(positionOf(arranged, 'b')?.y).toBeLessThan(positionOf(arranged, 'a')?.y ?? 0)
  })

  it('changes nothing the second time', () => {
    const once = arrangeStrudelFlowNodes(scattered, edges)

    expect(arrangeStrudelFlowNodes(once, edges)).toEqual(once)
  })

  it('finishes on a loop and keeps every node', () => {
    const loop = [node('a', 0, 0, true), node('b', 0, 100, true)]

    const arranged = arrangeStrudelFlowNodes(loop, [cable('a', 'b'), cable('b', 'a')])

    expect(arranged.map(({ id }) => id)).toEqual(['a', 'b'])
  })
})
