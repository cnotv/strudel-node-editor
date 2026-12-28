import { describe, expect, it } from 'vitest'
import {
  compressStrudelFlowArrange,
  findStrudelFlowArrangeCell,
  orderStrudelFlowArrangeParts,
  readStrudelFlowArrangeSequence,
  resizeStrudelFlowArrange,
  toggleStrudelFlowArrangeCycle,
  writeStrudelFlowArrange
} from './arrangeGrid'
import type { StrudelFlowNode } from './types'

const C0 = { part: 0, calls: '' }
const C1 = { part: 1, calls: '' }

describe('readStrudelFlowArrangeSequence', () => {
  it('gives each distinct pattern a part and silence no part', () => {
    // Arrange
    const sections = [
      { cycles: 2, elements: [{ pattern: 'intro', calls: '' }] },
      { cycles: 1, elements: [{ pattern: 'silence', calls: '' }] },
      { cycles: 2, elements: [{ pattern: 'verse', calls: '' }] },
      { cycles: 1, elements: [{ pattern: 'intro', calls: '' }] }
    ]

    // Act
    const result = readStrudelFlowArrangeSequence(sections)

    // Assert
    expect(result.parts).toEqual(['intro', 'verse'])
    expect(result.sequence).toEqual([[C0], [C0], [], [C1], [C1], [C0]])
  })
})

describe('readStrudelFlowArrangeSequence with stacked parts', () => {
  it('lets several parts play in one section', () => {
    // Arrange
    const sections = [
      {
        cycles: 2,
        elements: [
          { pattern: 'kick', calls: '' },
          { pattern: 'pad', calls: '.lpf(300)' }
        ]
      },
      {
        cycles: 1,
        elements: [
          { pattern: 'pad', calls: '' },
          { pattern: 'lead', calls: '' }
        ]
      }
    ]

    // Act
    const result = readStrudelFlowArrangeSequence(sections)

    // Assert
    expect(result.parts).toEqual(['kick', 'pad', 'lead'])
    expect(result.sequence).toEqual([
      [C0, { part: 1, calls: '.lpf(300)' }],
      [C0, { part: 1, calls: '.lpf(300)' }],
      [C1, { part: 2, calls: '' }]
    ])
  })
})

describe('findStrudelFlowArrangeCell', () => {
  it('finds the cell of a part that plays and nothing for one that sits out', () => {
    // Arrange
    const cycle = [C0, { part: 2, calls: '.lpf(300)' }]

    // Act / Assert
    expect(findStrudelFlowArrangeCell(cycle, 2)).toEqual({ part: 2, calls: '.lpf(300)' })
    expect(findStrudelFlowArrangeCell(cycle, 1)).toBeUndefined()
  })
})

describe('compressStrudelFlowArrange', () => {
  it('joins neighbouring cycles of one part', () => {
    // Arrange / Act
    const sections = compressStrudelFlowArrange([[C0], [C0], [], [C1], [C1], [C1]])

    // Assert
    expect(sections).toEqual([
      { cycles: 2, cells: [C0] },
      { cycles: 1, cells: [] },
      { cycles: 3, cells: [C1] }
    ])
  })
})

describe('toggleStrudelFlowArrangeCycle', () => {
  it.each([
    ['switches a part on in a silent cycle', [[C0], []], 1, 1, [[C0], [C1]]],
    ['plays beside the part that played', [[C0], [C0]], 1, 1, [[C0], [C0, C1]]],
    ['stops a part that already plays', [[C0], [C0, C1]], 1, 1, [[C0], [C0]]]
  ])('%s', (_name, sequence, part, cycle, expected) => {
    // Arrange / Act
    const toggled = toggleStrudelFlowArrangeCycle(sequence, part, cycle)

    // Assert
    expect(toggled).toEqual(expected)
  })
})

describe('resizeStrudelFlowArrange', () => {
  it('pads with silence and cuts from the end', () => {
    // Arrange
    const sequence = [[C0], [C1]]

    // Act
    const longer = resizeStrudelFlowArrange(sequence, 4)
    const shorter = resizeStrudelFlowArrange(longer, 1)

    // Assert
    expect(longer).toEqual([[C0], [C1], [], []])
    expect(shorter).toEqual([[C0]])
  })
})

describe('writeStrudelFlowArrange', () => {
  it('writes sections from the parts in cable order', () => {
    // Arrange / Act
    const code = writeStrudelFlowArrange([[C0], [C0], [], [C1]], ['s("bd")', 'note("c")'])

    // Assert
    expect(code).toBe('arrange([2, s("bd")], [1, silence], [1, note("c")])')
  })

  it('stacks the parts that play together in a section', () => {
    // Arrange / Act
    const code = writeStrudelFlowArrange(
      [[C0, { part: 1, calls: '.gain(.5)' }], [C0, { part: 1, calls: '.gain(.5)' }], [C1]],
      ['s("bd")', 'note("c")']
    )

    // Assert
    expect(code).toBe('arrange([2, stack(s("bd"), note("c").gain(.5))], [1, note("c")])')
  })

  it('plays silence when no cycle has a part', () => {
    // Arrange / Act
    const code = writeStrudelFlowArrange([[], [{ part: 3, calls: '' }]], ['s("bd")'])

    // Assert
    expect(code).toBe('silence')
  })
})

describe('orderStrudelFlowArrangeParts', () => {
  it('orders top to bottom, then left to right', () => {
    // Arrange
    const at = (id: string, x: number, y: number): StrudelFlowNode => ({
      id,
      type: 'strudel',
      position: { x, y },
      data: { kind: 'code', code: '' }
    })

    // Act
    const ordered = orderStrudelFlowArrangeParts([at('c', 0, 200), at('b', 50, 0), at('a', 0, 0)])

    // Assert
    expect(ordered.map((node) => node.id)).toEqual(['a', 'b', 'c'])
  })
})
