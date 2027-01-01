import { describe, expect, it } from 'vitest'
import { findStrudelFlowPartGroups } from './partGroups'
import { parseStrudelFlowCode } from './parseStrudelFlowCode'

const SONG = [
  'const chords = chord("<Am F>")',
  'const kick = s("bd*4").gain(.9)',
  'const pad = chord("<Am F>").voicing().s("sawtooth").lpf(600).gain(.4)',
  '$: arrange([4, kick], [4, stack(kick, pad)])'
].join('\n')

describe('findStrudelFlowPartGroups', () => {
  it('names each part after the constant the song declared, in lane order', () => {
    // Arrange
    const patch = parseStrudelFlowCode(SONG)

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])

    // Assert
    expect(groups.map((group) => group.name)).toEqual(['kick', 'pad'])
  })

  it('puts every node of a part in its group and none of another part', () => {
    // Arrange
    const patch = parseStrudelFlowCode(SONG)

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])

    // Assert
    const grouped = groups.flatMap((group) => group.memberIds)
    expect(new Set(grouped).size).toBe(grouped.length)
    expect(grouped).toHaveLength((patch?.nodes.length ?? 0) - 1)
    expect(groups.every((group) => group.memberIds.includes(group.tailId))).toBe(true)
  })

  it('makes one part of the chain of a patch without an Arrange node', () => {
    // Arrange
    const patch = parseStrudelFlowCode('$: note("c3 e3").s("sawtooth").gain(.5)')

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])

    // Assert
    expect(groups.map((group) => [...group.memberIds].sort())).toEqual([
      ['machine-1', 'notes-1', 'voice-1']
    ])
  })

  it('leaves a kit and the mix of the parts out of a part', () => {
    // Arrange
    const patch = parseStrudelFlowCode(
      [
        '$: stack(s("bd*4").gain(.9), s("~ sd").gain(.5), note("c3").s("sawtooth").lpf(400)).gain(.3)'
      ].join('\n')
    )

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])

    // Assert
    const kit = patch?.nodes.find((node) => node.data.kind === 'beats')
    expect(groups.flatMap((group) => group.memberIds)).not.toContain(kit?.id)
    expect(groups.map((group) => group.memberIds.length)).toEqual([3])
  })

  it('names the parts of a stack declared once after that stack, and numbers a repeat', () => {
    // Arrange
    const patch = parseStrudelFlowCode(
      [
        'const hook = n("0 1").s("piano")',
        'const keys = stack(hook.gain(.5), note("c e").s("piano"))',
        'const kick = s("bd*4")',
        '$: arrange([4, stack(kick, keys)])'
      ].join('\n')
    )

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])

    // Assert
    expect(groups.map((group) => group.name)).toEqual(['kick', 'keys', 'keys 2'])
  })
})
