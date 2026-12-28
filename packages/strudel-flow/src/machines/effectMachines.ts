import type { MachineDefinition } from './types'

export const EFFECT_MACHINES: MachineDefinition[] = [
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
    id: 'space',
    name: 'Space',
    description: 'A room reverb with size, fade and damping.',
    category: 'effect',
    finish: 'teal',
    sections: [
      {
        title: 'Room',
        controls: [
          {
            id: 'room',
            label: 'Room',
            functionName: 'room',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.4,
            curve: 'linear'
          },
          {
            id: 'roomSize',
            label: 'Size',
            functionName: 'roomsize',
            min: 0,
            max: 20,
            step: 0.1,
            defaultValue: 2,
            curve: 'linear'
          },
          {
            id: 'roomFade',
            label: 'Fade',
            functionName: 'roomfade',
            min: 0,
            max: 10,
            step: 0.1,
            defaultValue: 0.5,
            curve: 'linear'
          },
          {
            id: 'roomLowPass',
            label: 'Low pass',
            functionName: 'roomlp',
            min: 0,
            max: 20000,
            step: 1,
            defaultValue: 10000,
            curve: 'linear'
          },
          {
            id: 'roomDim',
            label: 'Dim',
            functionName: 'roomdim',
            min: 0,
            max: 20000,
            step: 1,
            defaultValue: 8000,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'gain',
    name: 'Gain',
    description: 'How loud the pattern plays.',
    category: 'effect',
    finish: 'cream',
    sections: [
      {
        title: 'Gain',
        controls: [
          {
            id: 'gain',
            label: 'Gain',
            functionName: 'gain',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 1,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'level',
    name: 'Level',
    description: 'Stereo pan and postgain.',
    category: 'effect',
    finish: 'metal',
    sections: [
      {
        title: 'Level',
        controls: [
          {
            id: 'pan',
            label: 'Pan',
            functionName: 'pan',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.5,
            curve: 'linear'
          },
          {
            id: 'postgain',
            label: 'Output',
            functionName: 'postgain',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 1,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'envelope',
    name: 'Envelope',
    description: 'An attack, decay, sustain and release shape.',
    category: 'effect',
    finish: 'cream',
    display: {
      kind: 'envelope',
      attackId: 'attack',
      decayId: 'decay',
      sustainId: 'sustain',
      releaseId: 'release'
    },
    sections: [
      {
        title: 'Envelope',
        controls: [
          {
            id: 'attack',
            label: 'Attack',
            functionName: 'attack',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 0.1,
            curve: 'linear'
          },
          {
            id: 'decay',
            label: 'Decay',
            functionName: 'decay',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 0.1,
            curve: 'linear'
          },
          {
            id: 'sustain',
            label: 'Sustain',
            functionName: 'sustain',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.7,
            curve: 'linear'
          },
          {
            id: 'release',
            label: 'Release',
            functionName: 'release',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 0.2,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'overdrive',
    name: 'Overdrive',
    description: 'A stomp box that drives the signal, shapes its tone and sets the level.',
    category: 'effect',
    finish: 'cream',
    switches: [{ id: 'crush', label: 'Crush', functionName: 'crush', onValue: 6 }],
    sections: [
      {
        title: 'Pedal',
        controls: [
          {
            id: 'drive',
            label: 'Drive',
            functionName: 'distort',
            min: 0,
            max: 3,
            step: 0.01,
            defaultValue: 0.5,
            curve: 'linear'
          },
          {
            id: 'tone',
            label: 'Tone',
            functionName: 'lpf',
            min: 200,
            max: 20000,
            step: 1,
            defaultValue: 8000,
            curve: 'log'
          },
          {
            id: 'output',
            label: 'Level',
            functionName: 'postgain',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 1,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'channel-strip',
    name: 'Channel strip',
    description: 'A mixing desk channel with gain, pan, a high cut and a low cut switch.',
    category: 'effect',
    finish: 'metal',
    switches: [{ id: 'lowCut', label: 'Low cut', functionName: 'hpf', onValue: 80 }],
    sections: [
      {
        title: 'Channel',
        controls: [
          {
            id: 'gain',
            label: 'Gain',
            functionName: 'gain',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 1,
            curve: 'linear'
          },
          {
            id: 'pan',
            label: 'Pan',
            functionName: 'pan',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.5,
            curve: 'linear'
          },
          {
            id: 'highCut',
            label: 'High cut',
            functionName: 'lpf',
            min: 1000,
            max: 20000,
            step: 1,
            defaultValue: 20000,
            curve: 'log',
            skipWhenDefault: true
          }
        ]
      }
    ]
  },
  {
    id: 'sweep',
    name: 'Sweep',
    description: 'Moves one setting up and down over a number of bars.',
    category: 'utility',
    finish: 'teal',
    sweep: true,
    sections: [
      {
        title: 'Sweep',
        controls: [
          {
            id: 'target',
            label: 'Target',
            functionName: 'lpf',
            min: 0,
            max: 2,
            step: 1,
            defaultValue: 0,
            curve: 'linear',
            options: ['lpf', 'hpf', 'gain']
          },
          {
            id: 'shape',
            label: 'Shape',
            functionName: 'sine',
            min: 0,
            max: 3,
            step: 1,
            defaultValue: 0,
            curve: 'linear',
            options: ['sine', 'saw', 'tri', 'square']
          },
          {
            id: 'low',
            label: 'Low',
            functionName: 'range',
            min: 0.01,
            max: 20000,
            step: 0.01,
            defaultValue: 250,
            curve: 'log'
          },
          {
            id: 'high',
            label: 'High',
            functionName: 'range',
            min: 0.01,
            max: 20000,
            step: 0.01,
            defaultValue: 700,
            curve: 'log'
          },
          {
            id: 'bars',
            label: 'Bars',
            functionName: 'slow',
            min: 1,
            max: 64,
            step: 1,
            defaultValue: 16,
            curve: 'linear'
          }
        ]
      }
    ]
  }
]
