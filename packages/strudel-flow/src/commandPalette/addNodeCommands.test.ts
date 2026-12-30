import { describe, expect, it, vi } from 'vitest'
import { STRUDEL_FLOW_NODE_DEFINITIONS } from '../nodeDefinitions'
import { searchPaletteCommands } from './searchCommands'
import { ADD_NODE_GROUP, ADD_NODE_QUERY, buildAddNodeCommands } from './addNodeCommands'

describe('buildAddNodeCommands', () => {
  it('offers every node definition, machines included, under the Add node group', () => {
    const commands = buildAddNodeCommands(STRUDEL_FLOW_NODE_DEFINITIONS, () => undefined)

    expect(commands).toHaveLength(STRUDEL_FLOW_NODE_DEFINITIONS.length)
    expect(commands.every((command) => command.group === ADD_NODE_GROUP)).toBe(true)
    expect(new Set(commands.map((command) => command.id)).size).toBe(commands.length)
  })

  it('adds a plain node by kind with no starting data', () => {
    const addNode = vi.fn()
    const definition = STRUDEL_FLOW_NODE_DEFINITIONS.find((candidate) => candidate.kind === 'beats')
    const [command] = buildAddNodeCommands(definition ? [definition] : [], addNode)

    command?.run()

    expect(addNode).toHaveBeenCalledWith('beats', undefined)
  })

  it('adds a machine node with the machine starting data', () => {
    const addNode = vi.fn()
    const definition = STRUDEL_FLOW_NODE_DEFINITIONS.find(
      (candidate) => candidate.machineId !== undefined
    )
    const [command] = buildAddNodeCommands(definition ? [definition] : [], addNode)

    command?.run()

    expect(addNode).toHaveBeenCalledWith(
      'machine',
      expect.objectContaining({ kind: 'machine', machineId: definition?.machineId })
    )
  })

  it('lists only nodes to add when the palette opens with the add query', () => {
    const commands = [
      ...buildAddNodeCommands(STRUDEL_FLOW_NODE_DEFINITIONS, () => undefined),
      { id: 'other', title: 'Jump', group: 'Nodes', run: () => undefined }
    ]

    const listed = searchPaletteCommands(commands, ADD_NODE_QUERY)

    expect(listed.length).toBe(STRUDEL_FLOW_NODE_DEFINITIONS.length)
    expect(listed.some((command) => command.id === 'other')).toBe(false)
  })
})
