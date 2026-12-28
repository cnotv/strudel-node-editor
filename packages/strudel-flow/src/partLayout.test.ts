import { describe, expect, it } from 'vitest'
import { separateStrudelFlowParts } from './partLayout'
import type { StrudelFlowMeasuredNode, StrudelFlowPartGroup } from './types'

const group = (id: string, memberIds: string[]): StrudelFlowPartGroup => ({
  id,
  name: id,
  tailId: memberIds[0] ?? '',
  arrangeId: 'arrange',
  memberIds,
  titles: [],
  laneNames: [id]
})

const measured = (id: string, x: number, y: number, width = 300, height = 200) => ({
  id,
  position: { x, y },
  dimensions: { width, height }
})

const settle = (
  groups: StrudelFlowPartGroup[],
  nodes: StrudelFlowMeasuredNode[]
): Record<string, number> =>
  Object.fromEntries(
    separateStrudelFlowParts(groups, nodes).map((moved) => [moved.id, moved.position.y])
  )

describe('separateStrudelFlowParts', () => {
  it('moves a part down so its panel header clears the panel above', () => {
    // Arrange
    const groups = [group('pad', ['pad-a', 'pad-b']), group('bass', ['bass-a', 'bass-b'])]
    const nodes = [
      measured('pad-a', 0, 0),
      measured('pad-b', 400, 0),
      measured('bass-a', 0, 210),
      measured('bass-b', 400, 210)
    ]

    // Act
    const moved = settle(groups, nodes)

    // Assert
    expect(moved['bass-a']).toBeGreaterThanOrEqual(200 + 24 + 72)
    expect(moved['bass-b']).toBe(moved['bass-a'])
    expect(moved['pad-a']).toBeUndefined()
  })

  it('moves a part clear of a node that is not in any part', () => {
    // Arrange
    const groups = [group('bass', ['bass-a', 'bass-b'])]
    const nodes = [
      measured('kit', 0, 0, 600, 300),
      measured('bass-a', 0, 310),
      measured('bass-b', 400, 310)
    ]

    // Act
    const moved = settle(groups, nodes)

    // Assert
    expect(moved['bass-a']).toBeGreaterThanOrEqual(300 + 72)
  })

  it('leaves parts that already have room where they are', () => {
    // Arrange
    const groups = [group('pad', ['pad-a', 'pad-b']), group('bass', ['bass-a', 'bass-b'])]
    const nodes = [
      measured('pad-a', 0, 0),
      measured('pad-b', 400, 0),
      measured('bass-a', 0, 600),
      measured('bass-b', 400, 600)
    ]

    // Act
    const moved = separateStrudelFlowParts(groups, nodes)

    // Assert
    expect(moved).toEqual([])
  })
})
