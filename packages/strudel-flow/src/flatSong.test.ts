import { describe, expect, it } from 'vitest'
import { compileStrudelFlow } from './compileStrudelFlow'
import { drawStrudelFlowParts } from './drawParts'
import { parseStrudelFlowCode } from './parseStrudelFlowCode'
import { findStrudelFlowPartGroups } from './partGroups'

const FLAT_SONG = [
  'setcpm(105/4)',
  '$: stack(',
  '  s("bd ~ ~ bd").gain(.85).mask("<1 0>"),',
  '  s("~ sd ~ ~").gain(.55).lpf(3500).room(.1),',
  '  s("hh*16").gain(.4)',
  ').gain(.3)',
  '$: note("e1 ~ e2 ~").s("gm_slap_bass_1").decay(.25).gain(.9)'
].join('\n')

describe('a song written as a flat stack without an arrangement', () => {
  it('opens its drums as one kit, with no bank when the song names none', () => {
    // Act
    const patch = parseStrudelFlowCode(FLAT_SONG)
    const kits = patch?.nodes.filter((node) => node.data.kind === 'beats') ?? []

    // Assert
    expect(kits).toHaveLength(1)
    const [kit] = kits
    expect(kit?.data.kind === 'beats' ? kit.data.bank : undefined).toBe('')
    expect(kit?.data.kind === 'beats' ? kit.data.rows.map((row) => row.sound) : []).toEqual([
      'bd',
      'sd',
      'hh'
    ])
  })

  it('keeps the calls a drum carries as written, so the sound is unchanged', () => {
    // Arrange
    const patch = parseStrudelFlowCode(FLAT_SONG)

    // Act
    const code = patch === null ? '' : compileStrudelFlow(patch).code

    // Assert
    expect(code).toContain('s("bd ~ ~ bd").gain(.85).mask("<1 0>")')
    expect(code).toContain('s("~ sd ~ ~").gain(.55).lpf(3500).room(.1)')
    expect(code).toContain('s("hh*16").gain(.4)')
  })

  it('draws each chain of nodes as one panel, though no Arrange node cables them', () => {
    // Arrange
    const patch = parseStrudelFlowCode(FLAT_SONG)

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])
    const drawn = drawStrudelFlowParts(patch?.nodes ?? [], patch?.edges ?? [], groups)

    // Assert
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.every((group) => group.memberIds.includes(group.tailId))).toBe(true)
    expect(drawn.panels.length).toBeGreaterThan(0)
    const grouped = groups.flatMap((group) => group.memberIds)
    expect(new Set(grouped).size).toBe(grouped.length)
  })

  it('leaves a lone drum as a plain Beats node', () => {
    // Act
    const patch = parseStrudelFlowCode('$: s("bd*4").gain(.8)')

    // Assert
    const beats = patch?.nodes.find((node) => node.data.kind === 'beats')
    expect(beats?.data.kind === 'beats' ? beats.data.bank : 'x').toBeUndefined()
  })

  it('names a part for the sound that plays it, not for its first node', () => {
    // Arrange
    const patch = parseStrudelFlowCode(
      '$: note("e1 ~ e2").s("gm_slap_bass_1").decay(.25)\n$: note("c4").s("gm_clavinet").gain(.5)'
    )

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])

    // Assert
    expect(groups.map((group) => group.name)).toEqual(['slap bass', 'clavinet'])
  })

  it('draws a Mask or a Visualizer that no instrument owns as a panel of its own', () => {
    // Arrange
    const patch = parseStrudelFlowCode(
      '$: stack(s("bd*4").gain(.9), s("~ sd").gain(.5)).mask("<1 0>")._punchcard()'
    )

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])
    const drawn = drawStrudelFlowParts(patch?.nodes ?? [], patch?.edges ?? [], groups)

    // Assert
    expect(drawn.panels.length).toBeGreaterThan(0)
    expect(groups.map((group) => group.name)).toContain('Mask')
  })
})
