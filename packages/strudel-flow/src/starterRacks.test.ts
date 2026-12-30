import { describe, expect, it } from 'vitest'
import { compileStrudelFlow } from './compileStrudelFlow'
import { readStrudelFlowGraphProblems } from './graphProblems'
import { createStrudelFlowStarterRacks } from './starterRacks'
import { appendRack } from './sets/rack'

describe('createStrudelFlowStarterRacks', () => {
  const racks = createStrudelFlowStarterRacks()

  it('offers a beat, a bass line and a full song', () => {
    expect(racks.map(({ name }) => name)).toEqual(['Beat', 'Bass line', 'Full song'])
  })

  it.each(racks.map((rack) => [rack.name, rack] as const))(
    'places %s on an empty canvas as a patch that compiles with nothing flagged',
    (_name, rack) => {
      const placed = appendRack([], [], rack)

      const compilation = compileStrudelFlow({
        nodes: placed.nodes,
        edges: placed.edges,
        beatsPerMinute: 120,
        beatsPerCycle: 4,
        setup: ''
      })

      expect(placed.nodes.length).toBe(rack.nodes.length)
      expect(compilation.errorMessage).toBeNull()
      expect(readStrudelFlowGraphProblems(placed.nodes, placed.edges)).toEqual({
        nodes: {},
        cables: {}
      })
    }
  )

  it('keeps every cable between nodes the rack contains', () => {
    racks.forEach((rack) => {
      const ids = rack.nodes.map(({ id }) => id)
      expect(
        rack.edges.every((edge) => ids.includes(edge.source) && ids.includes(edge.target))
      ).toBe(true)
    })
  })

  it('places the full song with its beat and its two voices in separate chains', () => {
    const fullSong = racks[2]

    expect(fullSong.nodes.filter(({ data }) => data.kind === 'voice')).toHaveLength(2)
    expect(fullSong.edges).toHaveLength(3)
  })
})
