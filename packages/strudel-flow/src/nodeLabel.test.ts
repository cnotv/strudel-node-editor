import { describe, expect, it } from 'vitest'
import { readStrudelFlowNodeTitle, renameStrudelFlowNode } from './nodeLabel'
import { readStrudelFlowNodeData } from './readStrudelFlowNodeData'
import { parseStrudelFlowCode } from './parseStrudelFlowCode'
import type { StrudelFlowNodeData } from './types'

const slow: StrudelFlowNodeData = { kind: 'slow', amount: 2 }

describe('node labels', () => {
  it('shows the kind title until a name is given, then the name', () => {
    expect(readStrudelFlowNodeTitle(slow, 'Slow')).toBe('Slow')
    expect(readStrudelFlowNodeTitle({ ...slow, label: 'Half time' }, 'Slow')).toBe('Half time')
  })

  it.each([
    { name: 'a new name', text: '  Half time ', expected: { ...slow, label: 'Half time' } },
    { name: 'blank text', text: '   ', expected: slow },
    { name: 'the kind title', text: 'Slow', expected: slow }
  ])('renames to $name', ({ text, expected }) => {
    const renamed = renameStrudelFlowNode({ ...slow, label: 'Old' }, text, 'Slow')

    expect(renamed).toMatchObject(expected)
    expect(renamed.label).toBe('label' in expected ? expected.label : undefined)
  })

  it('keeps a stored name and drops a blank or non-text one', () => {
    expect(readStrudelFlowNodeData('slow', { amount: 2, label: ' Half time ' }).label).toBe(
      'Half time'
    )
    expect(readStrudelFlowNodeData('slow', { amount: 2, label: '  ' }).label).toBeUndefined()
    expect(readStrudelFlowNodeData('slow', { amount: 2, label: 4 }).label).toBeUndefined()
  })

  it('keeps a name through a code edit that reuses the node', () => {
    const first = parseStrudelFlowCode('$: s("bd*4").slow(2)')
    const named = first?.nodes.map((node) =>
      node.data.kind === 'slow' ? { ...node, data: { ...node.data, label: 'Half time' } } : node
    )

    const reparsed = parseStrudelFlowCode('$: s("bd*4").slow(3)', named)

    const slowNode = reparsed?.nodes.find((node) => node.data.kind === 'slow')
    expect(slowNode?.data.label).toBe('Half time')
  })
})
