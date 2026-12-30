import { describe, expect, it } from 'vitest'
import { isAuditionKey, planAuditionEnd, planAuditionStart } from './audition'
import { createStrudelFlowNodeData } from './nodeDefaults'
import type { StrudelFlowNode } from './types'

const instrument = (id: string, muted = false): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x: 0, y: 0 },
  data: { ...createStrudelFlowNodeData('beats'), ...(muted ? { muted } : {}) }
})

const nodes = [instrument('beats-1'), instrument('beats-2', true), instrument('beats-3')]

const isMutedIn = (list: StrudelFlowNode[], id: string): boolean => {
  const data = list.find((node) => node.id === id)?.data
  return data !== undefined && 'muted' in data && data.muted === true
}

const apply = (
  list: StrudelFlowNode[],
  updates: { nodeId: string; data: StrudelFlowNode['data'] }[]
): StrudelFlowNode[] =>
  list.map((node) => {
    const update = updates.find((candidate) => candidate.nodeId === node.id)
    return update === undefined ? node : { ...node, data: update.data }
  })

describe('planAuditionStart', () => {
  it('mutes every other instrument and unmutes the audited one, remembering what each was', () => {
    const plan = planAuditionStart(nodes, [], 'beats-2')

    expect(plan).not.toBeNull()
    const during = apply(nodes, plan?.updates ?? [])
    expect(['beats-1', 'beats-2', 'beats-3'].map((id) => isMutedIn(during, id))).toEqual([
      true,
      false,
      true
    ])
    expect(plan?.snapshot).toEqual({ 'beats-1': false, 'beats-2': true, 'beats-3': false })
  })

  it('does nothing when the node is already alone or is not an instrument', () => {
    const alone = apply(nodes, planAuditionStart(nodes, [], 'beats-1')?.updates ?? [])

    expect(planAuditionStart(alone, [], 'beats-1')).toBeNull()
    expect(planAuditionStart(nodes, [], 'missing')).toBeNull()
  })
})

describe('planAuditionEnd', () => {
  it('puts every instrument back exactly as it was', () => {
    const plan = planAuditionStart(nodes, [], 'beats-2')
    const during = apply(nodes, plan?.updates ?? [])

    const after = apply(during, planAuditionEnd(during, plan?.snapshot ?? {}))

    expect(['beats-1', 'beats-2', 'beats-3'].map((id) => isMutedIn(after, id))).toEqual([
      false,
      true,
      false
    ])
  })

  it('changes nothing when the flags already match, and skips a node that was removed', () => {
    expect(planAuditionEnd(nodes, { 'beats-1': false, gone: true })).toEqual([])
  })
})

describe('isAuditionKey', () => {
  const press = (
    init: Partial<
      Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat'>
    >
  ) => new KeyboardEvent('keydown', { bubbles: true, ...init })

  it('accepts a bare S in either case of key', () => {
    expect(isAuditionKey(press({ key: 's' }))).toBe(true)
    expect(isAuditionKey(press({ key: 'S' }))).toBe(true)
  })

  it.each([
    { name: 'another key', init: { key: 'f' } },
    { name: 'Cmd+S, which saves', init: { key: 's', metaKey: true } },
    { name: 'Ctrl+S', init: { key: 's', ctrlKey: true } },
    { name: 'Alt+S', init: { key: 's', altKey: true } },
    { name: 'Shift+S', init: { key: 's', shiftKey: true } },
    { name: 'a held key', init: { key: 's', repeat: true } }
  ])('ignores $name', ({ init }) => {
    expect(isAuditionKey(press(init))).toBe(false)
  })
})
