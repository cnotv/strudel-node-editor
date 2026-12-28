import { describe, expect, it } from 'vitest'
import { drawStrudelFlowParts, resolveStrudelFlowPanelConnection } from './drawParts'
import type { StrudelFlowEdge, StrudelFlowNode, StrudelFlowPartGroup } from './types'

const node = (id: string, x: number, y: number): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x, y },
  data: { kind: 'code', code: id }
})

const edge = (source: string, target: string): StrudelFlowEdge => ({
  id: `${source}-${target}`,
  source,
  target
})

const group = (memberIds: string[]): StrudelFlowPartGroup => ({
  id: 'part-1',
  name: 'bass',
  tailId: 'tail',
  arrangeId: 'arrange',
  memberIds,
  titles: [],
  laneNames: ['bass']
})

const nodes = [
  node('tail', 600, 100),
  node('head', 0, 120),
  node('middle', 300, 100),
  node('arrange', 1200, 0),
  node('chords', -400, 0)
]
const edges = [
  edge('chords', 'head'),
  edge('head', 'middle'),
  edge('middle', 'tail'),
  edge('tail', 'arrange')
]

describe('drawStrudelFlowParts', () => {
  it('draws one panel at the top left of a part, holding its nodes in cable order', () => {
    // Act
    const drawn = drawStrudelFlowParts(nodes, edges, [group(['tail', 'head', 'middle'])])

    // Assert
    expect(drawn.panels).toHaveLength(1)
    expect(drawn.panels[0]?.id).toBe('part-1')
    expect(drawn.panels[0]?.position).toEqual({ x: 0, y: 100 })
    expect(drawn.panels[0]?.data.members.map((member) => member.id)).toEqual([
      'head',
      'middle',
      'tail'
    ])
  })

  it('hides the nodes of the part and runs their outside cables to the panel', () => {
    // Act
    const drawn = drawStrudelFlowParts(nodes, edges, [group(['tail', 'head', 'middle'])])

    // Assert
    expect(drawn.hiddenNodeIds).toEqual(['tail', 'head', 'middle'])
    expect(drawn.edges.map((drawnEdge) => [drawnEdge.source, drawnEdge.target])).toEqual([
      ['chords', 'part-1'],
      ['part-1', 'arrange']
    ])
  })

  it('leaves a part of one node as the node it is', () => {
    // Act
    const drawn = drawStrudelFlowParts(nodes, edges, [group(['tail'])])

    // Assert
    expect(drawn.panels).toEqual([])
    expect(drawn.hiddenNodeIds).toEqual([])
    expect(drawn.edges).toEqual(edges)
  })
})

describe('resolveStrudelFlowPanelConnection', () => {
  it('enters a part at its first node and leaves it from its last', () => {
    // Arrange
    const { panels } = drawStrudelFlowParts(nodes, edges, [group(['tail', 'head', 'middle'])])

    // Act
    const into = resolveStrudelFlowPanelConnection({ source: 'chords', target: 'part-1' }, panels)
    const out = resolveStrudelFlowPanelConnection({ source: 'part-1', target: 'arrange' }, panels)

    // Assert
    expect(into).toEqual({ source: 'chords', target: 'head' })
    expect(out).toEqual({ source: 'tail', target: 'arrange' })
  })
})
