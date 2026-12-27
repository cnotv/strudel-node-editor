import { BUILT_IN_MACHINES } from './machines/builtInMachines'
import type { StrudelFlowNodeData, StrudelFlowNodeDefinition } from './types'

const MACHINE_CATEGORIES = {
  instrument: 'Instruments',
  effect: 'Effects',
  utility: 'Effects'
} as const

const MACHINE_NODE_DEFINITIONS: StrudelFlowNodeDefinition[] = BUILT_IN_MACHINES.map((machine) => ({
  kind: 'machine',
  machineId: machine.id,
  title: machine.name,
  category: MACHINE_CATEGORIES[machine.category],
  description: machine.description
}))

/** Every node the flow palette offers, in the order it lists them. */
export const STRUDEL_FLOW_NODE_DEFINITIONS: StrudelFlowNodeDefinition[] = [
  {
    kind: 'pad',
    title: 'Pad',
    category: 'Instruments',
    description: 'An eight-step note grid on a key and scale.'
  },
  {
    kind: 'beats',
    title: 'Beats',
    category: 'Instruments',
    description: 'Drum tracks of any sample, such as cp or 808bd, on a step grid.'
  },
  {
    kind: 'chords',
    title: 'Chords',
    category: 'Instruments',
    description: 'A chord progression with editable scale degrees.'
  },
  {
    kind: 'notes',
    title: 'Notes',
    category: 'Instruments',
    description: 'A note line in mini notation, such as c3 [e3 g3].'
  },
  {
    kind: 'samples',
    title: 'Samples',
    category: 'Instruments',
    description: 'A line of samples, rests and groups, such as bd*2 [~ sd].'
  },
  {
    kind: 'code',
    title: 'Code',
    category: 'Instruments',
    description: 'One custom Strudel expression.'
  },
  {
    kind: 'arrange',
    title: 'Arrange',
    category: 'Effects',
    description: 'Plays the chains cabled into it one after another, each for the cycles you pick.'
  },
  {
    kind: 'voice',
    title: 'Voice',
    category: 'Sounds',
    description: 'The synth or sample bank that plays the notes.'
  },
  ...MACHINE_NODE_DEFINITIONS,
  {
    kind: 'space',
    title: 'Space',
    category: 'Effects',
    description: 'A room reverb with size, fade and damping.'
  },
  {
    kind: 'gain',
    title: 'Gain',
    category: 'Effects',
    description: 'How loud the pattern plays.'
  },
  {
    kind: 'level',
    title: 'Level',
    category: 'Effects',
    description: 'Stereo pan and postgain.'
  },
  {
    kind: 'mask',
    title: 'Mask',
    category: 'Effects',
    description: 'Which steps or cycles of the pattern play, such as <1 1 1 0>.'
  },
  {
    kind: 'struct',
    title: 'Struct',
    category: 'Effects',
    description: 'Which steps of the pattern hit, picked with switches.'
  },
  {
    kind: 'slow',
    title: 'Slow',
    category: 'Effects',
    description: 'Stretches each cycle over more time.'
  },
  {
    kind: 'voicing',
    title: 'Voicing',
    category: 'Effects',
    description: 'Spreads chord symbols into played notes.'
  },
  {
    kind: 'envelope',
    title: 'Envelope',
    category: 'Effects',
    description: 'An attack, decay, sustain and release shape.'
  },
  {
    kind: 'visualizer',
    title: 'Visualizer',
    category: 'Effects',
    description: 'A pianoroll, punchcard, scope, spiral, pitch wheel or spectrum of the pattern.'
  },
  {
    kind: 'effect',
    title: 'Effect',
    category: 'Effects',
    description: 'Any other Strudel call, such as fast(2) or jux(rev).'
  }
]

/**
 * The definition the palette and a node's header read their title from.
 * @param data - the node's data; a machine node is told apart by its machine
 * @returns the matching definition
 */
export const getStrudelFlowNodeDefinition = (
  data: StrudelFlowNodeData
): StrudelFlowNodeDefinition =>
  STRUDEL_FLOW_NODE_DEFINITIONS.find(
    (definition) =>
      definition.kind === data.kind &&
      (data.kind !== 'machine' || definition.machineId === data.machineId)
  ) ?? STRUDEL_FLOW_NODE_DEFINITIONS[0]
