import { describe, expect, it } from 'vitest'
import {
  alignSelection,
  hasSelectedInstrument,
  muteSelection,
  willMuteSelection
} from './groupActions'
import { createStrudelFlowNodeData } from './nodeDefaults'
import type { StrudelFlowNode } from './types'

const beats = (id: string, x: number, y: number, muted = false): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x, y },
  data: {
    ...createStrudelFlowNodeData('beats'),
    ...(muted ? { muted } : {})
  }
})

const slow = (id: string, x: number, y: number): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x, y },
  data: { kind: 'slow', amount: 2 }
})

const isMuted = (node: StrudelFlowNode | undefined): boolean =>
  node !== undefined && 'muted' in node.data && node.data.muted === true

describe('muteSelection', () => {
  const nodes = [beats('a', 0, 0), beats('b', 0, 0, true), beats('c', 0, 0), slow('s', 0, 0)]

  it('mutes every selected instrument when any still sounds', () => {
    const result = muteSelection(nodes, ['a', 'b', 's'])

    expect(isMuted(result.find((node) => node.id === 'a'))).toBe(true)
    expect(isMuted(result.find((node) => node.id === 'b'))).toBe(true)
  })

  it('unmutes them when all are already muted', () => {
    const muted = muteSelection(nodes, ['a', 'b'])

    const result = muteSelection(muted, ['a', 'b'])

    expect(isMuted(result.find((node) => node.id === 'a'))).toBe(false)
    expect(isMuted(result.find((node) => node.id === 'b'))).toBe(false)
  })

  it('leaves unselected nodes and non-instruments alone', () => {
    const result = muteSelection(nodes, ['a', 's'])

    expect(isMuted(result.find((node) => node.id === 'c'))).toBe(false)
    expect(result.find((node) => node.id === 's')).toBe(nodes[3])
  })

  it('says what the next press does and whether it can act at all', () => {
    expect(willMuteSelection(nodes, ['a'])).toBe(true)
    expect(willMuteSelection(nodes, ['b'])).toBe(false)
    expect(hasSelectedInstrument(nodes, ['s'])).toBe(false)
    expect(hasSelectedInstrument(nodes, ['s', 'c'])).toBe(true)
  })
})

describe('alignSelection', () => {
  const nodes = [slow('a', 50, 10), slow('b', 20, 90), slow('c', 80, 40), slow('d', 5, 5)]

  it('lines the selection up on its leftmost edge, keeping each height', () => {
    const result = alignSelection(nodes, ['a', 'b', 'c'], 'left')

    expect(result.map((node) => node.position)).toEqual([
      { x: 20, y: 10 },
      { x: 20, y: 90 },
      { x: 20, y: 40 },
      { x: 5, y: 5 }
    ])
  })

  it('lines the selection up on its top edge, keeping each column', () => {
    const result = alignSelection(nodes, ['a', 'b', 'c'], 'top')

    expect(result.map((node) => node.position)).toEqual([
      { x: 50, y: 10 },
      { x: 20, y: 10 },
      { x: 80, y: 10 },
      { x: 5, y: 5 }
    ])
  })
})
