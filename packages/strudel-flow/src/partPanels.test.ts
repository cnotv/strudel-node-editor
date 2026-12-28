import { describe, expect, it } from 'vitest'
import { planStrudelFlowPartPanels } from './partPanels'
import type { StrudelFlowPartGroup } from './types'

const group = (id: string, memberIds: string[]): StrudelFlowPartGroup => ({
  id,
  name: 'bass',
  tailId: memberIds[0] ?? '',
  arrangeId: 'arrange',
  memberIds,
  titles: [],
  laneNames: ['bass']
})

const measured = (id: string, x: number, y: number, width: number, height: number) => ({
  id,
  position: { x, y },
  dimensions: { width, height }
})

describe('planStrudelFlowPartPanels', () => {
  it('draws one panel around the measured nodes of a part, with room for its title above', () => {
    // Arrange
    const groups = [group('part-1', ['a', 'b'])]
    const nodes = [measured('a', 100, 200, 300, 100), measured('b', 500, 250, 200, 200)]

    // Act
    const panels = planStrudelFlowPartPanels(groups, nodes)

    // Assert
    expect(panels).toEqual([
      expect.objectContaining({
        id: 'panel-part-1',
        position: { x: 76, y: 128 },
        data: { kind: 'partPanel', name: 'bass', width: 648, height: 346 }
      })
    ])
  })

  it('leaves a part of one node without a panel because that node already is an instrument', () => {
    // Act
    const panels = planStrudelFlowPartPanels(
      [group('part-1', ['a'])],
      [measured('a', 0, 0, 300, 100)]
    )

    // Assert
    expect(panels).toEqual([])
  })

  it('waits for a part whose nodes are not all measured yet', () => {
    // Act
    const panels = planStrudelFlowPartPanels(
      [group('part-1', ['a', 'b'])],
      [measured('a', 0, 0, 300, 100)]
    )

    // Assert
    expect(panels).toEqual([])
  })
})
