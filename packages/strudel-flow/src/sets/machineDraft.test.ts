import { describe, expect, it } from 'vitest'
import {
  addDraftKnob,
  createBlankMachineDraft,
  createUserMachineId,
  draftFromMachine,
  draftToMachine,
  findDraftProblems,
  removeDraftKnob,
  updateDraftKnob
} from './machineDraft'
import { compileMachinePattern } from '../machines/compileMachine'

describe('machine draft', () => {
  it('adds a knob once per function', () => {
    // Arrange
    const draft = addDraftKnob(createBlankMachineDraft(), 'lpf')

    // Act
    const again = addDraftKnob(draft, 'lpf')

    // Assert
    expect(again.knobs).toHaveLength(1)
    expect(again.knobs[0]?.label).toBe('Lpf')
  })

  it('reports what is missing before a machine can be saved', () => {
    // Arrange / Act
    const problems = findDraftProblems(createBlankMachineDraft())

    // Assert
    expect(problems).toEqual(['Give the machine a name.', 'Add at least one function.'])
  })

  it('reports a range that cannot work', () => {
    // Arrange
    const draft = updateDraftKnob(
      { ...addDraftKnob(createBlankMachineDraft(), 'lpf'), name: 'Tone' },
      0,
      { min: 0, max: 1, defaultValue: 5, curve: 'log' }
    )

    // Act
    const problems = findDraftProblems(draft)

    // Assert
    expect(problems).toEqual([
      'lpf: the default must sit inside the range.',
      'lpf: a log curve needs a minimum above zero.'
    ])
  })

  it('removes a knob by position', () => {
    // Arrange
    const draft = addDraftKnob(addDraftKnob(createBlankMachineDraft(), 'lpf'), 'lpq')

    // Act
    const removed = removeDraftKnob(draft, 0)

    // Assert
    expect(removed.knobs.map((knob) => knob.functionName)).toEqual(['lpq'])
  })

  it('numbers a machine id when the name is taken', () => {
    expect(createUserMachineId('My lead', [])).toBe('user-my-lead')
    expect(createUserMachineId('My lead', ['user-my-lead'])).toBe('user-my-lead-2')
    expect(createUserMachineId('!!!', [])).toBe('user-machine')
  })

  it('builds an effect that writes one call per knob, and edits back into the same form', () => {
    // Arrange
    const draft = updateDraftKnob(
      { ...addDraftKnob(addDraftKnob(createBlankMachineDraft(), 'lpf'), 'lpq'), name: ' My lead ' },
      0,
      { min: 20, max: 20000, defaultValue: 1500, curve: 'log', step: 1 }
    )

    // Act
    const machine = draftToMachine(draft, 'user-my-lead')
    const code = compileMachinePattern(machine, { 'lpf-1': 900, 'lpq-2': 0.5 }, 's("bd")')

    // Assert
    expect(machine.name).toBe('My lead')
    expect(code).toBe('s("bd").lpf(900).lpq(0.5)')
    expect(draftFromMachine(machine).knobs).toEqual(draft.knobs)
    expect(draftFromMachine(machine).editingId).toBe('user-my-lead')
  })
})
