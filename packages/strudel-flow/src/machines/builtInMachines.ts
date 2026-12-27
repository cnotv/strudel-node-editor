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
  }
]
