import { describe, expect, it } from 'vitest'
import { validateMachineDefinition } from './validateMachine'
import { BUILT_IN_MACHINES } from './builtInMachines'

const knownFunctionNames = new Set([
  'lpf',
  'lpq',
  'delay',
  'delaytime',
  'delayfeedback',
  'gain',
  'release',
  's',
  'note',
  'room',
  'roomsize',
  'roomfade',
  'roomlp',
  'roomdim',
  'pan',
  'postgain',
  'attack',
  'decay',
  'sustain',
  'distort',
  'crush',
  'hpf',
  'detune',
  'speed',
  'begin',
  'end',
  'chop',
  'cut',
  'loop',
  'legato',
  'clip',
  'sine',
  'range',
  'slow'
])

const validControl = {
  id: 'cutoff',
  label: 'Cutoff',
  functionName: 'lpf',
  min: 20,
  max: 20000,
  step: 1,
  defaultValue: 1500,
  curve: 'log'
}

const machineWith = (control: Record<string, unknown>): Record<string, unknown> => ({
  id: 'mine',
  name: 'Mine',
  description: 'A test machine.',
  category: 'effect',
  finish: 'cream',
  sections: [{ title: 'Tone', controls: [{ ...validControl, ...control }] }]
})

describe('validateMachineDefinition', () => {
  it.each(BUILT_IN_MACHINES.map((machine) => [machine.id, machine] as const))(
    'accepts the built-in %s machine',
    (_id, machine) => {
      // Arrange / Act
      const result = validateMachineDefinition(machine, knownFunctionNames)

      // Assert
      expect(result).toEqual({ ok: true, definition: machine })
    }
  )

  it.each([
    ['null', null],
    ['a string', 'filter'],
    ['an array', []],
    [
      'no sections',
      { id: 'a', name: 'A', description: 'A.', category: 'effect', finish: 'cream', sections: [] }
    ],
    ['an unknown category', { ...machineWith({}), category: 'toy' }],
    ['an unknown finish', { ...machineWith({}), finish: 'gold' }],
    ['an empty name', { ...machineWith({}), name: '  ' }]
  ])('rejects %s', (_label, candidate) => {
    // Arrange / Act
    const result = validateMachineDefinition(candidate, knownFunctionNames)

    // Assert
    expect(result.ok).toBe(false)
  })

  it.each([
    ['a function Strudel does not have', { functionName: 'eval' }, 'eval'],
    ['an inverted range', { min: 10, max: 5 }, 'range'],
    ['a zero step', { step: 0 }, 'step'],
    ['a default outside the range', { defaultValue: 99999 }, 'default'],
    ['a log curve starting at zero', { min: 0, curve: 'log' }, 'log'],
    ['a non-number maximum', { max: '20000' }, 'max'],
    ['an unknown curve', { curve: 'cubic' }, 'curve']
  ])('names the problem with %s', (_label, change, mention) => {
    // Arrange / Act
    const result = validateMachineDefinition(machineWith(change), knownFunctionNames)

    // Assert
    expect(result.ok).toBe(false)
    expect(result.ok ? [] : result.errors.join(' ')).toContain(mention)
  })

  it('rejects two controls with the same id', () => {
    // Arrange
    const candidate = {
      ...machineWith({}),
      sections: [{ title: 'Tone', controls: [validControl, validControl] }]
    }

    // Act
    const result = validateMachineDefinition(candidate, knownFunctionNames)

    // Assert
    expect(result.ok).toBe(false)
  })

  it('rejects a machine with more controls than the faceplate can hold', () => {
    // Arrange
    const controls = Array.from({ length: 25 }, (_, index) => ({
      ...validControl,
      id: `control-${index}`
    }))
    const candidate = { ...machineWith({}), sections: [{ title: 'Many', controls }] }

    // Act
    const result = validateMachineDefinition(candidate, knownFunctionNames)

    // Assert
    expect(result.ok).toBe(false)
  })

  it.each([
    ['a token that closes the string', { tokens: ['bd")'] }],
    ['a token with a space', { tokens: ['bd sd'] }],
    ['a sound with a quote', { sound: 'saw"tooth' }],
    ['an unknown function', { functionName: 'hush' }],
    ['a default step beyond the tokens', { defaultSteps: [2] }],
    ['no tokens', { tokens: [] }]
  ])('refuses a sequencer row with %s', (_name, change) => {
    // Arrange
    const drums = BUILT_IN_MACHINES.find((machine) => machine.id === 'drum-machine')
    const row = { ...drums?.sequencer?.rows[0], ...change }
    const candidate = { ...drums, sequencer: { stepCount: 16, rows: [row] } }

    // Act
    const result = validateMachineDefinition(candidate, knownFunctionNames)

    // Assert
    expect(result.ok).toBe(false)
  })

  it('refuses a sequencer with too many steps', () => {
    // Arrange
    const drums = BUILT_IN_MACHINES.find((machine) => machine.id === 'drum-machine')
    const candidate = { ...drums, sequencer: { ...drums?.sequencer, stepCount: 33 } }

    // Act
    const result = validateMachineDefinition(candidate, knownFunctionNames)

    // Assert
    expect(result.ok).toBe(false)
  })
})
