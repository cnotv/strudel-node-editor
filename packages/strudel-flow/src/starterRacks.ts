import { arrangeStrudelFlowNodes } from './autoArrange'
import { createStrudelFlowMachineData } from './machines/machineNodeData'
import { createStrudelFlowNodeData } from './nodeDefaults'
import { createRackFromSelection } from './sets/rack'
import type { StrudelFlowRack } from './sets/types'
import type { StrudelFlowEdge, StrudelFlowNode, StrudelFlowNodeData } from './types'

type StarterSketch = {
  id: string
  name: string
  nodes: [string, StrudelFlowNodeData][]
  cables: [string, string][]
}

const SKETCHES: StarterSketch[] = [
  {
    id: 'starter-beat',
    name: 'Beat',
    nodes: [
      ['beats', createStrudelFlowNodeData('beats')],
      ['filter', createStrudelFlowMachineData('filter')]
    ],
    cables: [['beats', 'filter']]
  },
  {
    id: 'starter-bass-line',
    name: 'Bass line',
    nodes: [
      ['notes', createStrudelFlowNodeData('notes')],
      ['voice', createStrudelFlowNodeData('voice')],
      ['filter', createStrudelFlowMachineData('filter')]
    ],
    cables: [
      ['notes', 'voice'],
      ['voice', 'filter']
    ]
  },
  {
    id: 'starter-full-song',
    name: 'Full song',
    nodes: [
      ['beats', createStrudelFlowNodeData('beats')],
      ['chords', createStrudelFlowNodeData('chords')],
      ['chordVoice', createStrudelFlowNodeData('voice')],
      ['notes', createStrudelFlowNodeData('notes')],
      ['bassVoice', createStrudelFlowNodeData('voice')],
      ['space', createStrudelFlowMachineData('space')]
    ],
    cables: [
      ['chords', 'chordVoice'],
      ['notes', 'bassVoice'],
      ['bassVoice', 'space']
    ]
  }
]

const buildStarter = (sketch: StarterSketch): StrudelFlowRack => {
  const nodes: StrudelFlowNode[] = sketch.nodes.map(([id, data]) => ({
    id,
    type: 'strudel',
    position: { x: 0, y: 0 },
    data
  }))
  const edges: StrudelFlowEdge[] = sketch.cables.map(([source, target]) => ({
    id: `${source}-${target}`,
    source,
    target
  }))
  const arranged = arrangeStrudelFlowNodes(nodes, edges)
  return (
    createRackFromSelection(
      sketch.id,
      sketch.name,
      arranged,
      edges,
      nodes.map(({ id }) => id)
    ) ?? { id: sketch.id, name: sketch.name, nodes: [], edges: [] }
  )
}

/**
 * The patches an empty canvas offers to begin with, built from the same nodes and cables the
 * user would place by hand and laid out in signal order, so each is ready to edit.
 * @returns a beat, a bass line and a fuller song, as racks the canvas can place
 */
export const createStrudelFlowStarterRacks = (): StrudelFlowRack[] => SKETCHES.map(buildStarter)
