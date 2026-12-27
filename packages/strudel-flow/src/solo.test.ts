import { describe, expect, it } from 'vitest'
import {
  findStrudelFlowInstrumentIdsBySound,
  isStrudelFlowSoloed,
  planStrudelFlowSolo
} from './solo'
import type { StrudelFlowEdge, StrudelFlowNode } from './types'

const node = (
  id: string,
  kind: 'pad' | 'beats' | 'voice' | 'gain',
  muted = false
): StrudelFlowNode =>
  ({
    id,
    type: 'strudel',
    position: { x: 0, y: 0 },
    data:
      kind === 'gain'
        ? { kind: 'machine', machineId: 'gain', values: { gain: 0.5 } }
        : { kind, ...(muted ? { muted } : {}) }
  }) as StrudelFlowNode

const edge = (source: string, target: string): StrudelFlowEdge => ({
  id: `${source}-${target}`,
  source,
  target
})

describe('planStrudelFlowSolo', () => {
  it('mutes every other instrument and leaves effects alone', () => {
    // Arrange
    const nodes = [node('a', 'pad'), node('b', 'beats'), node('c', 'gain')]

    // Act
    const plan = planStrudelFlowSolo(nodes, [], 'a')

    // Assert
    expect(plan).toEqual([{ nodeId: 'b', muted: true }])
  })

  it('unmutes the soloed instrument when it was muted', () => {
    // Arrange
    const nodes = [node('a', 'pad', true), node('b', 'beats')]

    // Act
    const plan = planStrudelFlowSolo(nodes, [], 'a')

    // Assert
    expect(plan).toEqual([
      { nodeId: 'a', muted: false },
      { nodeId: 'b', muted: true }
    ])
  })

  it('unmutes everything when the instrument is already soloed', () => {
    // Arrange
    const nodes = [node('a', 'pad'), node('b', 'beats', true)]

    // Act
    const plan = planStrudelFlowSolo(nodes, [], 'a')

    // Assert
    expect(isStrudelFlowSoloed(nodes, [], 'a')).toBe(true)
    expect(plan).toEqual([{ nodeId: 'b', muted: false }])
  })

  it('solos the instrument a voice is wired to', () => {
    // Arrange
    const nodes = [node('a', 'pad'), node('b', 'beats'), node('v', 'voice')]
    const edges = [edge('a', 'v')]

    // Act
    const plan = planStrudelFlowSolo(nodes, edges, 'v')

    // Assert
    expect(plan).toEqual([{ nodeId: 'b', muted: true }])
  })

  it('is not a solo when one instrument is all there is', () => {
    expect(isStrudelFlowSoloed([node('a', 'pad')], [], 'a')).toBe(false)
  })
})

describe('findStrudelFlowInstrumentIdsBySound', () => {
  it('finds an instrument that names the sound only through a setup variable', () => {
    // Arrange
    const nodes = [
      {
        id: 'a',
        type: 'strudel',
        position: { x: 0, y: 0 },
        data: { kind: 'code', code: 'kick4.gain(.7)' }
      },
      { id: 'b', type: 'strudel', position: { x: 0, y: 0 }, data: { kind: 'code', code: 'offHat' } }
    ] as StrudelFlowNode[]
    const code = 'const kick4 = s("bd*4").gain(1.1)\nconst offHat = s("~ hh").fast(4)'

    // Act
    const kickIds = findStrudelFlowInstrumentIdsBySound(nodes, [], 'bd', code)
    const hatIds = findStrudelFlowInstrumentIdsBySound(nodes, [], 'hh', code)

    // Assert
    expect(kickIds).toEqual(['a'])
    expect(hatIds).toEqual(['b'])
  })

  it('reads a setup variable whose sound is named on a later line', () => {
    // Arrange
    const nodes = [
      { id: 'a', type: 'strudel', position: { x: 0, y: 0 }, data: { kind: 'code', code: 'organ' } },
      { id: 'b', type: 'strudel', position: { x: 0, y: 0 }, data: { kind: 'code', code: 'bass' } }
    ] as StrudelFlowNode[]
    const code = [
      'const organ = note("<e3 g3>")',
      '  .sound("gm_drawbar_organ").lpf(2000)',
      '',
      'const bass = note(`<',
      '  [e1 ~ e2]',
      '>`).sound("gm_electric_bass_finger")',
      '',
      'arrange([2, organ])'
    ].join('\n')

    // Act
    const organIds = findStrudelFlowInstrumentIdsBySound(nodes, [], 'gm_drawbar_organ', code)
    const bassIds = findStrudelFlowInstrumentIdsBySound(nodes, [], 'gm_electric_bass_finger', code)

    // Assert
    expect(organIds).toEqual(['a'])
    expect(bassIds).toEqual(['b'])
  })
})
