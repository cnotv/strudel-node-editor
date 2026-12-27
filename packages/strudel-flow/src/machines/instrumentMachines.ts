import type { MachineDefinition } from './types'

export const INSTRUMENT_MACHINES: MachineDefinition[] = [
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
            defaultValue: 0.4,
            curve: 'linear'
          }
        ]
      }
    ],
    switches: [{ id: 'crush', label: 'Crush', functionName: 'crush', onValue: 8 }]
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
    ],
    switches: [
      { id: 'accent', label: 'Accent', functionName: 'postgain', onValue: 1.4 },
      { id: 'slide', label: 'Slide', functionName: 'legato', onValue: 1 }
    ]
  },
  {
    id: 'piano',
    name: 'Piano',
    description: 'A sixteen step piano with clip, room and delay.',
    category: 'instrument',
    finish: 'cream',
    sequencer: {
      stepCount: 16,
      rows: [
        {
          id: 'keys',
          label: 'Keys',
          functionName: 'note',
          tokens: ['c4', 'e4', 'g4'],
          sound: 'gm_piano',
          defaultSteps: [1, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0]
        }
      ]
    },
    sections: [
      {
        title: 'Piano',
        controls: [
          {
            id: 'clip',
            label: 'Clip',
            functionName: 'clip',
            min: 0.1,
            max: 2,
            step: 0.01,
            defaultValue: 0.8,
            curve: 'linear'
          },
          {
            id: 'room',
            label: 'Room',
            functionName: 'room',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.35,
            curve: 'linear'
          },
          {
            id: 'delay',
            label: 'Delay',
            functionName: 'delay',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.3,
            curve: 'linear'
          },
          {
            id: 'level',
            label: 'Level',
            functionName: 'gain',
            min: 0,
            max: 1.5,
            step: 0.01,
            defaultValue: 0.6,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'riser-and-roll',
    name: 'Riser and roll',
    description: 'A white noise riser and a snare roll for a build-up.',
    category: 'instrument',
    finish: 'teal',
    sequencer: {
      stepCount: 16,
      rows: [
        {
          id: 'noise',
          label: 'Noise',
          functionName: 's',
          tokens: ['white'],
          defaultSteps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        },
        {
          id: 'roll',
          label: 'Roll',
          functionName: 's',
          tokens: ['sd'],
          defaultSteps: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1]
        }
      ]
    },
    sections: [
      {
        title: 'Build',
        controls: [
          {
            id: 'highpass',
            label: 'High-pass',
            functionName: 'hpf',
            min: 20,
            max: 12000,
            step: 1,
            defaultValue: 400,
            curve: 'log'
          },
          {
            id: 'decay',
            label: 'Decay',
            functionName: 'decay',
            min: 0.01,
            max: 0.5,
            step: 0.01,
            defaultValue: 0.08,
            curve: 'linear'
          },
          {
            id: 'level',
            label: 'Level',
            functionName: 'gain',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.2,
            curve: 'linear'
          }
        ]
      }
    ]
  },
  {
    id: 'poly-synth',
    matchWholeRun: true,
    name: 'Poly synth',
    description: 'An analogue polysynth: oscillator, filter and envelope.',
    category: 'sound',
    finish: 'metal',
    sections: [
      {
        title: 'Oscillator',
        controls: [
          {
            id: 'wave',
            label: 'Wave',
            functionName: 's',
            min: 0,
            max: 3,
            step: 1,
            defaultValue: 2,
            curve: 'linear',
            options: ['sine', 'triangle', 'sawtooth', 'square']
          },
          {
            id: 'detune',
            label: 'Detune',
            functionName: 'detune',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.1,
            curve: 'linear'
          }
        ]
      },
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
            defaultValue: 3000,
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
      },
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
            defaultValue: 0.01,
            curve: 'linear'
          },
          {
            id: 'decay',
            label: 'Decay',
            functionName: 'decay',
            min: 0,
            max: 2,
            step: 0.01,
            defaultValue: 0.2,
            curve: 'linear'
          },
          {
            id: 'sustain',
            label: 'Sustain',
            functionName: 'sustain',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0.6,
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
    id: 'sampler-pads',
    matchWholeRun: true,
    name: 'Sampler pads',
    description: 'Eight pads that each pick a sample, with pitch, start, end, chop and choke.',
    category: 'instrument',
    finish: 'cream',
    sequencer: {
      stepCount: 8,
      rows: [
        {
          id: 'pads',
          label: 'Pads',
          functionName: 's',
          tokens: ['bd', 'sd', 'hh', 'cp'],
          defaultSteps: [1, 0, 2, 0, 1, 0, 2, 3]
        }
      ]
    },
    switches: [{ id: 'loop', label: 'Loop', functionName: 'loop', onValue: 1 }],
    sections: [
      {
        title: 'Sample',
        controls: [
          {
            id: 'pitch',
            label: 'Pitch',
            functionName: 'speed',
            min: 0.25,
            max: 4,
            step: 0.01,
            defaultValue: 1,
            curve: 'log'
          },
          {
            id: 'start',
            label: 'Start',
            functionName: 'begin',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 0,
            curve: 'linear'
          },
          {
            id: 'end',
            label: 'End',
            functionName: 'end',
            min: 0,
            max: 1,
            step: 0.01,
            defaultValue: 1,
            curve: 'linear'
          },
          {
            id: 'chop',
            label: 'Chop',
            functionName: 'chop',
            min: 1,
            max: 16,
            step: 1,
            defaultValue: 1,
            curve: 'linear'
          },
          {
            id: 'choke',
            label: 'Choke',
            functionName: 'cut',
            min: 0,
            max: 4,
            step: 1,
            defaultValue: 0,
            curve: 'linear'
          }
        ]
      }
    ]
  }
]
