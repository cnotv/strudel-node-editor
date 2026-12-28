import { describe, expect, it } from 'vitest'
import { compileStrudelFlow } from './compileStrudelFlow'
import { parseStrudelFlowCode } from './parseStrudelFlowCode'
import { findStrudelFlowPartGroups } from './partGroups'
import type { StrudelFlowBeatsData } from './types'

const SONG = [
  'setcpm(128/4)',
  'const kick = s("bd*4").bank("RolandTR909").gain(.95)',
  'const clap = s("~ cp ~ [cp ~ ~ <~ cp>]").bank("RolandTR909").gain(.45).room(.25)',
  'const shaker = s("hh*16").bank("RolandTR909").gain("[.12 .08 .22 .1]*4")',
  'const roll = s("<~!6 sd*8 sd*16>").bank("RolandTR909").gain(saw.range(.2, .55))',
  'const pad = note("c3 e3").s("sawtooth")',
  'const intro = stack(kick, shaker, pad)',
  'const drop = stack(kick, clap, shaker, roll, pad.gain(.5))',
  '$: arrange([4, intro], [4, drop])'
].join('\n')

const readKit = (code: string): StrudelFlowBeatsData | null => {
  const data = parseStrudelFlowCode(code)?.nodes.find((node) => node.data.kind === 'beats')?.data
  return data?.kind === 'beats' ? data : null
}

describe('a song with several drums', () => {
  it('opens as one kit holding each drum as written', () => {
    // Act
    const kit = readKit(SONG)

    // Assert
    expect(kit?.bank).toBe('RolandTR909')
    expect(kit?.separateLanes).toBe(true)
    expect(kit?.rows.map((row) => [row.sound, row.pattern, row.level, row.extras])).toEqual([
      ['bd', 'bd*4', '.95', undefined],
      ['hh', 'hh*16', '"[.12 .08 .22 .1]*4"', undefined],
      ['cp', '~ cp ~ [cp ~ ~ <~ cp>]', '.45', '.room(.25)'],
      ['sd', '<~!6 sd*8 sd*16>', 'saw.range(.2, .55)', undefined]
    ])
  })

  it('keeps a lane for each drum, so each switches on and off by section', () => {
    // Arrange
    const patch = parseStrudelFlowCode(SONG)

    // Act
    const groups = findStrudelFlowPartGroups(patch?.nodes ?? [], patch?.edges ?? [])
    const arrange = patch?.nodes.find((node) => node.data.kind === 'arrange')

    // Assert
    expect(groups.map((group) => group.name)).toEqual(['drums', 'pad'])
    expect(groups[0]?.laneNames).toEqual(['kick', 'shaker', 'clap', 'roll'])
    expect(arrange?.data.kind === 'arrange' ? arrange.data.sequence : null).toEqual([
      ...Array.from({ length: 4 }, () => [
        { part: 0, calls: '' },
        { part: 1, calls: '' },
        { part: 4, calls: '' }
      ]),
      ...Array.from({ length: 4 }, () => [
        { part: 0, calls: '' },
        { part: 1, calls: '' },
        { part: 2, calls: '' },
        { part: 3, calls: '' },
        { part: 4, calls: '.gain(.5)' }
      ])
    ])
  })

  it('writes the drums back as the song wrote them', () => {
    // Arrange
    const patch = parseStrudelFlowCode(SONG)

    // Act
    const compiled = patch === null ? '' : compileStrudelFlow(patch).code

    // Assert
    expect(compiled).toContain('s("bd*4").bank("RolandTR909").gain(.95)')
    expect(compiled).toContain(
      's("~ cp ~ [cp ~ ~ <~ cp>]").bank("RolandTR909").gain(.45).room(.25)'
    )
    expect(compiled).toContain('s("hh*16").bank("RolandTR909").gain("[.12 .08 .22 .1]*4")')
    expect(compiled).toContain('s("<~!6 sd*8 sd*16>").bank("RolandTR909").gain(saw.range(.2, .55))')
  })

  it('does not make a kit of a single drum', () => {
    // Act
    const kit = readKit(
      [
        'const kick = s("bd*4").bank("RolandTR909")',
        'const pad = note("c3").s("sawtooth")',
        '$: arrange([4, stack(kick, pad)])'
      ].join('\n')
    )

    // Assert
    expect(kit?.separateLanes).toBeUndefined()
    expect(kit?.rows.every((row) => row.pattern === undefined)).toBe(true)
  })
})
