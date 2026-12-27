import { describe, expect, it } from 'vitest'
import { foldStrudelFlowPartGroups } from './foldPartGroups'
import { findStrudelFlowPartGroups } from './partGroups'
import { parseStrudelFlowCode } from './parseStrudelFlowCode'

const patch = parseStrudelFlowCode(
  [
    'const kick = s("bd*4").gain(.9)',
    'const pad = chord("<Am F>").voicing().s("sawtooth").lpf(600).gain(.4)',
    '$: arrange([4, kick], [4, stack(kick, pad)])'
  ].join('\n')
)
const nodes = patch?.nodes ?? []
const edges = patch?.edges ?? []
const groups = findStrudelFlowPartGroups(nodes, edges)

describe('foldStrudelFlowPartGroups', () => {
  it('hides every node of a folded part and cables its card into the Arrange node', () => {
    // Act
    const folded = foldStrudelFlowPartGroups(nodes, edges, groups, [])

    // Assert
    expect(folded.cards.map((card) => card.type)).toEqual(['partGroup', 'partGroup'])
    expect(folded.hiddenNodeIds).toHaveLength(nodes.length - 1)
    expect(folded.edges.map((edge) => edge.source)).toEqual(groups.map((group) => group.id))
  })

  it('keeps an open part as it is, under a header', () => {
    // Act
    const folded = foldStrudelFlowPartGroups(nodes, edges, groups, [groups[1].id])

    // Assert
    expect(folded.hiddenNodeIds).toEqual(groups[0].memberIds)
    expect(folded.cards[1].data.isOpen).toBe(true)
    expect(folded.edges).toHaveLength(groups[1].memberIds.length - 1 + 2)
  })

  it('does not change the patch', () => {
    // Arrange
    const before = JSON.stringify({ nodes, edges })

    // Act
    foldStrudelFlowPartGroups(nodes, edges, groups, [])

    // Assert
    expect(JSON.stringify({ nodes, edges })).toBe(before)
  })
})
