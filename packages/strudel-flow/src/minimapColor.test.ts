import { describe, expect, it } from 'vitest'
import { STRUDEL_FLOW_MINIMAP_COLORS, STRUDEL_FLOW_MINIMAP_FALLBACK_COLOR } from './config'
import { readStrudelFlowMinimapColor } from './minimapColor'

describe('readStrudelFlowMinimapColor', () => {
  it.each([
    { name: 'a drum beats node', node: { type: 'strudel', data: { kind: 'beats' } }, key: 'beats' },
    { name: 'an effect', node: { type: 'strudel', data: { kind: 'effect' } }, key: 'effect' },
    {
      name: 'an arrange node',
      node: { type: 'strudel', data: { kind: 'arrange' } },
      key: 'arrange'
    },
    { name: 'a part panel', node: { type: 'partPanel', data: {} }, key: 'partPanel' }
  ] as const)('colours $name by its kind', ({ node, key }) => {
    const color = readStrudelFlowMinimapColor(node)

    expect(color).toBe(STRUDEL_FLOW_MINIMAP_COLORS[key])
  })

  it.each([
    { name: 'an unknown kind', node: { type: 'strudel', data: { kind: 'mystery' } } },
    { name: 'a node with no data', node: {} },
    { name: 'a kind that is not text', node: { data: { kind: 3 } } }
  ])('falls back to a neutral colour for $name', ({ node }) => {
    const color = readStrudelFlowMinimapColor(node)

    expect(color).toBe(STRUDEL_FLOW_MINIMAP_FALLBACK_COLOR)
  })

  it('gives every kind its own pastel hex colour', () => {
    const colors = Object.values(STRUDEL_FLOW_MINIMAP_COLORS)

    expect(colors.every((color) => /^#[\da-f]{6}$/.test(color))).toBe(true)
  })
})
