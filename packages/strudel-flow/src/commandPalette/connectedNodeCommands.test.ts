import { describe, expect, it, vi } from 'vitest'
import { STRUDEL_FLOW_NODE_DEFINITIONS } from '../nodeDefinitions'
import { searchPaletteCommands } from './searchCommands'
import {
  buildConnectedNodeCommands,
  CONNECT_NODE_GROUP,
  CONNECT_NODE_QUERY
} from './connectedNodeCommands'

const definitionOf = (kind: string) =>
  STRUDEL_FLOW_NODE_DEFINITIONS.filter((candidate) => candidate.kind === kind)

describe('buildConnectedNodeCommands', () => {
  it('leaves out instruments, which have no input, and keeps the rest', () => {
    const commands = buildConnectedNodeCommands(STRUDEL_FLOW_NODE_DEFINITIONS, 'beats-1', vi.fn())

    const titles = commands.map((command) => command.title)
    expect(titles).not.toContain('Beats')
    expect(titles).toContain('Slow')
    expect(commands.length).toBeGreaterThan(0)
    expect(commands.length).toBeLessThan(STRUDEL_FLOW_NODE_DEFINITIONS.length)
  })

  it('adds the node and connects it to the cable source when picked', () => {
    const addAndConnect = vi.fn()
    const [command] = buildConnectedNodeCommands(definitionOf('slow'), 'beats-1', addAndConnect)

    command?.run()

    expect(addAndConnect).toHaveBeenCalledWith('beats-1', 'slow', undefined)
  })

  it('keeps ids apart from the plain add commands and lists them under their own group', () => {
    const commands = buildConnectedNodeCommands(STRUDEL_FLOW_NODE_DEFINITIONS, 'a', vi.fn())

    expect(commands.every((command) => command.id.startsWith('connect-add:'))).toBe(true)
    expect(commands.every((command) => command.group === CONNECT_NODE_GROUP)).toBe(true)
  })

  it('lists only these nodes when the palette opens with the connect query', () => {
    const commands = buildConnectedNodeCommands(STRUDEL_FLOW_NODE_DEFINITIONS, 'a', vi.fn())

    const found = searchPaletteCommands(commands, CONNECT_NODE_QUERY)

    expect(found).toHaveLength(commands.length)
  })
})
