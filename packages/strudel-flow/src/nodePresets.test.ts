import { describe, expect, it } from 'vitest'
import {
  applyPreset,
  parseNodePresets,
  readPresetGroup,
  removePreset,
  savePreset
} from './nodePresets'
import type { StrudelFlowNodeData } from './types'

const slow = (
  amount: number,
  extra: Partial<{ label: string; muted: boolean }> = {}
): StrudelFlowNodeData => ({ kind: 'slow', amount, ...extra })

describe('readPresetGroup', () => {
  it('files a plain node by kind, a machine by machine and a function by name', () => {
    expect(readPresetGroup(slow(2))).toBe('slow')
    expect(readPresetGroup({ kind: 'machine', machineId: 'acid', values: {} })).toBe('machine:acid')
    expect(readPresetGroup({ kind: 'function', name: 'lpf', parameters: [] })).toBe('function:lpf')
  })
})

describe('savePreset and removePreset', () => {
  it('saves the settings under the trimmed name, without the node name or mute', () => {
    const saved = savePreset({}, slow(4, { label: 'Half', muted: true }), '  Slow wash ')

    expect(saved.slow).toEqual([
      { name: 'Slow wash', data: expect.objectContaining({ amount: 4 }) }
    ])
    expect(saved.slow[0].data.label).toBeUndefined()
    expect('muted' in saved.slow[0].data && saved.slow[0].data.muted).toBeFalsy()
  })

  it('replaces a preset of the same name and keeps the others', () => {
    const first = savePreset(savePreset({}, slow(2), 'A'), slow(3), 'B')

    const replaced = savePreset(first, slow(9), 'A')

    expect(replaced.slow.map((preset) => preset.name)).toEqual(['B', 'A'])
    expect(replaced.slow.find((preset) => preset.name === 'A')?.data).toMatchObject({ amount: 9 })
  })

  it('ignores a blank name', () => {
    const presets = {}

    expect(savePreset(presets, slow(2), '   ')).toBe(presets)
  })

  it('deletes by name from the node group only', () => {
    const presets = savePreset(savePreset({}, slow(2), 'A'), slow(3), 'B')

    expect(removePreset(presets, slow(1), 'A').slow.map((preset) => preset.name)).toEqual(['B'])
  })
})

describe('applyPreset', () => {
  it('gives the node the preset settings and keeps its own name and mute', () => {
    const preset = { name: 'P', data: slow(8) }

    const applied = applyPreset(slow(2, { label: 'Mine', muted: true }), preset)

    expect(applied).toMatchObject({ kind: 'slow', amount: 8, label: 'Mine', muted: true })
  })

  it('does not mute or name a node that was not', () => {
    const applied = applyPreset(slow(2), { name: 'P', data: slow(8) })

    expect(applied.label).toBeUndefined()
    expect('muted' in applied && applied.muted).toBeFalsy()
  })
})

describe('parseNodePresets', () => {
  it('round-trips what was saved', () => {
    const saved = savePreset({}, slow(4), 'Wash')

    expect(parseNodePresets(JSON.stringify(saved))).toEqual(saved)
  })

  it.each([
    { name: 'nothing stored', raw: null },
    { name: 'text that is not JSON', raw: '{nope' },
    { name: 'a list', raw: '[1]' },
    { name: 'groups that are not lists', raw: JSON.stringify({ slow: 'x' }) },
    { name: 'a preset with no name', raw: JSON.stringify({ slow: [{ data: { kind: 'slow' } }] }) },
    {
      name: 'a preset of an unknown kind',
      raw: JSON.stringify({ x: [{ name: 'A', data: { kind: 'nope' } }] })
    }
  ])('reads $name as no usable presets', ({ raw }) => {
    const parsed = parseNodePresets(raw)

    expect(Object.values(parsed).flat()).toEqual([])
  })

  it('repairs a stored preset against the node defaults', () => {
    const raw = JSON.stringify({ slow: [{ name: 'A', data: { kind: 'slow', amount: 'bad' } }] })

    const [preset] = parseNodePresets(raw).slow

    expect(preset.data.kind).toBe('slow')
    expect(typeof (preset.data.kind === 'slow' && preset.data.amount)).toBe('number')
  })
})
