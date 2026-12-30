import { describe, expect, it } from 'vitest'
import { searchPaletteCommands } from './searchCommands'
import type { PaletteCommand } from './types'

const build = (id: string, title: string, extra: Partial<PaletteCommand> = {}): PaletteCommand => ({
  id,
  title,
  group: 'Nodes',
  run: () => undefined,
  ...extra
})

const COMMANDS = [
  build('a', 'Kick drum', { detail: 'Drum kit' }),
  build('b', 'Acid bass', { detail: 'Machine', keywords: ['303'] }),
  build('c', 'Bass line', { detail: 'Notes' }),
  build('d', 'Reverb', { detail: 'Effect', group: 'Effects' })
]

const idsFor = (query: string): string[] =>
  searchPaletteCommands(COMMANDS, query).map((command) => command.id)

describe('searchPaletteCommands', () => {
  it.each([
    { query: '', expected: ['a', 'b', 'c', 'd'] },
    { query: '   ', expected: ['a', 'b', 'c', 'd'] },
    { query: 'bass', expected: ['c', 'b'] },
    { query: 'KICK', expected: ['a'] },
    { query: 'effect', expected: ['d'] },
    { query: '303', expected: ['b'] },
    { query: 'bass machine', expected: ['b'] },
    { query: 'zzz', expected: [] }
  ])('lists $expected for "$query"', ({ query, expected }) => {
    expect(idsFor(query)).toEqual(expected)
  })

  it('keeps registration order within a rank', () => {
    const tied = [build('x', 'Delay one'), build('y', 'Delay two')]

    expect(searchPaletteCommands(tied, 'delay').map((command) => command.id)).toEqual(['x', 'y'])
  })
})
