import type { MachineDefinition } from './types'

export const BUILT_IN_MACHINES: MachineDefinition[] = [
  {
    id: 'filter',
    name: 'Filter',
    description: 'A low-pass filter and its resonance.',
    category: 'effect',
    finish: 'metal',
    sections: [
      {
        title: 'Filter',
        controls: [
          {
            id: 'cutoff',
            label: 'Cutoff',
            functionName: 'lpf',
            min: 20,
            max: 20000,
            step: 1,
            defaultValue: 1500,
            curve: 'log'
          },
          {
            id: 'resonance',
            label: 'Resonance',
            functionName: 'lpq',
            min: 0.1,
            max: 20,
            step: 0.1,
            defaultValue: 1,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'delay',
    name: 'Delay',
    description: 'A feedback delay with mix and time.',
    category: 'effect',
    finish: 'teal',
    sections: [
      {
        title: 'Echo',
        controls: [
          {
            id: 'mix',
            label: 'Mix',
            functionName: 'delay',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.5,
            curve: 'linear'
          },
          {
            id: 'time',
            label: 'Time',
            functionName: 'delaytime',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.25,
            curve: 'linear'
          },
          {
            id: 'feedback',
            label: 'Feedback',
            functionName: 'delayfeedback',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.4,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'drum-machine',
    name: 'Drum machine',
    description: 'A sixteen step drum machine with kick, snare, hat and clap.',
    category: 'instrument',
    finish: 'cream',
    sequencer: {
      stepCount: 16,
      rows: [
        {
          id: 'kick',
          label: 'Kick',
          functionName: 's',
          tokens: ['bd'],
          defaultSteps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
        },
        {
          id: 'snare',
          label: 'Snare',
          functionName: 's',
          tokens: ['sd'],
          defaultSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
        },
        {
          id: 'hat',
          label: 'Hat',
          functionName: 's',
          tokens: ['hh'],
          defaultSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]
        },
        {
          id: 'clap',
          label: 'Clap',
          functionName: 's',
          tokens: ['cp'],
          defaultSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]
        }
      ]
    },
    sections: [
      {
        title: 'Output',
        controls: [
          {
            id: 'tone',
            label: 'Tone',
            functionName: 'lpf',
            min: 200,
            max: 20000,
            step: 1,
            defaultValue: 12000,
            curve: 'log'
          },
          {
            id: 'level',
            label: 'Level',
            functionName: 'gain',
            min: 0,
            max: 1.5,
            step: 0.01,
            defaultValue: 0.9,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'acid-bass',
    name: 'Acid bass',
    description: 'A sixteen step bass line with a resonant filter, low and high notes.',
    category: 'instrument',
    finish: 'metal',
    sequencer: {
      stepCount: 16,
      rows: [
        {
          id: 'bass',
          label: 'Bass',
          functionName: 'note',
          tokens: ['c2', 'c3'],
          sound: 'sawtooth',
          defaultSteps: [1, 0, 1, 1, 0, 1, 0, 2, 1, 0, 1, 0, 2, 0, 1, 0]
        }
      ]
    },
    sections: [
      {
        title: 'Filter',
        controls: [
          {
            id: 'cutoff',
            label: 'Cutoff',
            functionName: 'lpf',
            min: 100,
            max: 8000,
            step: 1,
            defaultValue: 700,
            curve: 'log'
          },
          {
            id: 'resonance',
            label: 'Resonance',
            functionName: 'lpq',
            min: 0.1,
            max: 20,
            step: 0.1,
            defaultValue: 12,
            curve: 'linear'
          },
          {
            id: 'decay',
            label: 'Decay',
            functionName: 'release',
            min: 0.05,
            max: 1,
            step: 0.01,
            defaultValue: 0.15,
            curve: 'linear'
          },
          {
            id: 'level',
            label: 'Level',
            functionName: 'gain',
            min: 0,
            max: 1.5,
            step: 0.01,
            defaultValue: 0.8,
            curve: 'linear'
          }
        ]
      }
    ]
  }
]
