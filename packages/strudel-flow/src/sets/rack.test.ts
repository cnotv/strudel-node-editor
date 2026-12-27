import { describe, expect, it } from 'vitest'
import { appendRack, createRackFromSelection, placeRack } from './rack'
import { createStrudelFlowMachineData } from '../machines/machineNodeData'
import type { StrudelFlowEdge, StrudelFlowNode } from '../types'

const machineNode = (id: string, machineId: string, x: number, y: number): StrudelFlowNode => ({
  id,
  type: 'strudel',
  position: { x, y },
  data: createStrudelFlowMachineData(machineId)
})

const NODES = [
  machineNode('machine-1', 'delay', 300, 200),
  machineNode('machine-2', 'space', 600, 220),
  machineNode('machine-3', 'gain', 900, 200)
]
const EDGES: StrudelFlowEdge[] = [
  { id: 'machine-1-machine-2', source: 'machine-1', target: 'machine-2' },
  { id: 'machine-2-machine-3', source: 'machine-2', target: 'machine-3' }
]

describe('racks', () => {
  it('keeps the selected nodes, the cables between them and positions from the top left', () => {
    // Arrange / Act
    const rack = createRackFromSelection('rack-1', ' Dub ', NODES, EDGES, [
      'machine-1',
      'machine-2'
    ])

    // Assert
    expect(rack?.name).toBe('Dub')
    expect(rack?.nodes.map((node) => node.position)).toEqual([
      { x: 0, y: 0 },
      { x: 300, y: 20 }
    ])
    expect(rack?.edges.map((edge) => edge.id)).toEqual(['machine-1-machine-2'])
  })

  it('refuses a selection of fewer than two nodes', () => {
    expect(createRackFromSelection('rack-1', 'One', NODES, EDGES, ['machine-1'])).toBeNull()
  })

  it('places a rack with new ids, moved to the origin, with its cables following', () => {
    // Arrange
    const rack = createRackFromSelection('rack-1', 'Dub', NODES, EDGES, ['machine-1', 'machine-2'])
    if (rack === null) {
      throw new Error('the rack was not made')
    }

    // Act
    const placed = placeRack(rack, NODES, { x: 50, y: 60 })

    // Assert
    expect(placed.nodes.map((node) => node.id)).toEqual(['machine-4', 'machine-5'])
    expect(placed.nodes[1]?.position).toEqual({ x: 350, y: 80 })
    expect(placed.edges).toEqual([
      { id: 'machine-4-machine-5', source: 'machine-4', target: 'machine-5' }
    ])
  })

  it('adds a rack to a canvas without touching what is there', () => {
    // Arrange
    const rack = createRackFromSelection('rack-1', 'Dub', NODES, EDGES, ['machine-1', 'machine-2'])
    if (rack === null) {
      throw new Error('the rack was not made')
    }

    // Act
    const added = appendRack(NODES, EDGES, rack)

    // Assert
    expect(added.nodes).toHaveLength(NODES.length + 2)
    expect(added.nodes.slice(0, NODES.length)).toEqual(NODES)
    expect(added.edges).toHaveLength(EDGES.length + 1)
  })
})
