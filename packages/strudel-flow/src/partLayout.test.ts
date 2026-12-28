import { describe, expect, it } from 'vitest'
import { stackStrudelFlowPartPanels } from './partLayout'
import type { StrudelFlowMeasuredNode, StrudelFlowPartGroup } from './types'

const group = (id: string): StrudelFlowPartGroup => ({
  id,
  name: id,
  tailId: `${id}-tail`,
  arrangeId: 'arrange',
  memberIds: [`${id}-a`, `${id}-b`],
  titles: [],
  laneNames: [id]
})

const measured = (id: string, y: number, height: number): StrudelFlowMeasuredNode => ({
  id,
  position: { x: 0, y },
  dimensions: { width: 900, height }
})

describe('stackStrudelFlowPartPanels', () => {
  it('stacks panels in lane order so a later lane never ends up above an earlier one', () => {
    // Arrange
    const groups = [group('pad'), group('arp'), group('bass')]
    const nodes = [measured('bass', 0, 300), measured('pad', 100, 400), measured('arp', 150, 200)]

    // Act
    const stacked = stackStrudelFlowPartPanels(groups, nodes)
    const top = (id: string): number => stacked.find((node) => node.id === id)?.position.y ?? NaN

    // Assert
    expect(top('arp')).toBeGreaterThanOrEqual(top('pad') + 400)
    expect(top('bass')).toBeGreaterThanOrEqual(top('arp') + 200)
  })

  it('leaves a panel that already has room where it is, and every other node', () => {
    // Arrange
    const groups = [group('pad'), group('arp')]
    const nodes = [measured('pad', 0, 100), measured('arp', 500, 100), measured('kit', 50, 50)]

    // Act
    const stacked = stackStrudelFlowPartPanels(groups, nodes)

    // Assert
    expect(stacked).toEqual(nodes)
  })
})
