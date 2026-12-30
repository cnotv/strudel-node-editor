import { describe, expect, it } from 'vitest'
import { classifyConnectionTargets } from './connectionTargets'

describe('classifyConnectionTargets', () => {
  it('marks the nodes that accept the cable and the ones that refuse it', () => {
    const states = classifyConnectionTargets(['a', 'b', 'c'], 'a', (nodeId) => nodeId === 'c')

    expect(states).toEqual({ a: 'incompatible', b: 'incompatible', c: 'compatible' })
  })

  it('never offers the node the cable starts from, even if the rules would allow it', () => {
    const states = classifyConnectionTargets(['a', 'b'], 'a', () => true)

    expect(states).toEqual({ a: 'incompatible', b: 'compatible' })
  })

  it('marks every node incompatible when nothing accepts the cable', () => {
    const states = classifyConnectionTargets(['a', 'b'], 'a', () => false)

    expect(Object.values(states).every((state) => state === 'incompatible')).toBe(true)
  })

  it('returns nothing for an empty canvas', () => {
    expect(classifyConnectionTargets([], 'a', () => true)).toEqual({})
  })
})
