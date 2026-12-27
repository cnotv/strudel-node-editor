import { afterEach, describe, expect, it } from 'vitest'
import { parseStrudelFlowCode } from '../parseStrudelFlowCode'
import { compileStrudelFlow } from '../compileStrudelFlow'
import { compileMachinePattern } from './compileMachine'
import { readStrudelFlowMachineData } from './machineNodeData'
import { setUserMachines } from './machineRegistry'
import { generateStrudelFlowNodePattern } from '../nodePatterns'
import { createUserSets } from '../sets/createUserSets'
import { addDraftKnob, createBlankMachineDraft } from '../sets/machineDraft'
import { BUILT_IN_MACHINES } from './builtInMachines'

const machineIdsOf = (code: string): string[] =>
  (parseStrudelFlowCode(code)?.nodes ?? []).flatMap((node) =>
    node.data.kind === 'machine' ? [node.data.machineId] : [node.data.kind]
  )

const findMachine = (id: string) => {
  const machine = BUILT_IN_MACHINES.find((candidate) => candidate.id === id)
  if (machine === undefined) {
    throw new Error(`missing built-in machine ${id}`)
  }
  return machine
}

describe('reading machines back from code', () => {
  it.each([
    ['note("c3").lpf(900).lpq(2)', 'filter', 'filter'],
    ['note("c3").distort(1).lpf(5000).postgain(1)', 'overdrive', 'overdrive'],
    ['note("c3").gain(.8).pan(.5)', 'channel-strip', 'channel-strip'],
    ['note("c3").pan(.3).postgain(1.2)', 'level', 'level'],
    ['note("c3").attack(.1).decay(.2).sustain(.5).release(.3)', 'envelope', 'envelope']
  ])('reads %s as the longest fitting machine', (code, _label, expectedMachine) => {
    expect(machineIdsOf(code)).toContain(expectedMachine)
  })

  it('does not turn a partly written Poly synth into one', () => {
    expect(machineIdsOf('note("c3").s("sawtooth").detune(.1).lpf(900)')).not.toContain('poly-synth')
  })

  it('reads a whole Poly synth back as one node', () => {
    // Arrange
    const synth = findMachine('poly-synth')
    const values = Object.fromEntries(
      synth.sections.flatMap((section) =>
        section.controls.map((control) => [control.id, control.default])
      )
    )
    const code = compileMachinePattern(synth, values, 'note("c3")')

    // Act / Assert
    expect(machineIdsOf(`$: ${code}`)).toEqual(['notes', 'poly-synth'])
  })

  it('keeps a lone s() call a Voice', () => {
    expect(machineIdsOf('note("c3").s("sawtooth")')).toEqual(['notes', 'voice'])
  })

  it('keeps a gain after a filter as its own node', () => {
    expect(machineIdsOf('note("c3").lpf(400).gain(.6)')).toEqual(['notes', 'filter', 'gain'])
  })

  it.each(['drum-machine', 'acid-bass', 'sampler-pads'])(
    'reads what %s writes back as the same machine',
    (machineId) => {
      // Arrange
      const machine = findMachine(machineId)
      const code = compileMachinePattern(
        machine,
        Object.fromEntries(
          [
            ...machine.sections.flatMap((section) => section.controls.map((control) => control.id)),
            ...(machine.switches ?? []).map((machineSwitch) => machineSwitch.id)
          ].map((id) => [id, 1])
        ),
        ''
      )

      // Act
      const parsed = parseStrudelFlowCode(`$: ${code}`)

      // Assert
      expect(parsed?.nodes.map((node) => node.data.kind)).toEqual(['machine'])
    }
  )

  it('keeps the switches of the Acid bass through a code edit', () => {
    // Arrange
    const code = '$: note("c2 ~ c2 e2 ~ ~ c2 ~").s("sawtooth").lpf(600).postgain(1.4).legato(1)'

    // Act
    const parsed = parseStrudelFlowCode(code)
    const compiled = parsed === null ? '' : compileStrudelFlow(parsed).code

    // Assert
    expect(compiled).toContain('.postgain(1.4)')
    expect(compiled).toContain('.legato(1)')
  })
})

describe('reading a user machine back from code', () => {
  afterEach(() => {
    setUserMachines([])
  })

  it('reads the calls of a machine the user made as that machine', () => {
    // Arrange
    const sets = createUserSets(new Set(['shape', 'coarse']))
    const draft = addDraftKnob(addDraftKnob(createBlankMachineDraft(), 'shape'), 'coarse')
    sets.saveMachine({ ...draft, name: 'Crunch' })

    // Act
    const ids = machineIdsOf('$: note("c3").shape(0.5).coarse(0.5)')

    // Assert
    expect(ids).toEqual(['notes', 'user-crunch'])
  })

  it('falls back to function nodes once the machine is deleted', () => {
    // Arrange
    const sets = createUserSets(new Set(['shape', 'coarse']))
    const draft = addDraftKnob(addDraftKnob(createBlankMachineDraft(), 'shape'), 'coarse')
    sets.saveMachine({ ...draft, name: 'Crunch' })
    sets.deleteMachine('user-crunch')

    // Act
    const ids = machineIdsOf('$: note("c3").shape(0.5).coarse(0.5)')

    // Assert
    expect(ids).not.toContain('user-crunch')
  })

  it('keeps a node of a deleted machine and passes the sound through', () => {
    // Arrange
    const data = { kind: 'machine' as const, machineId: 'user-gone', values: { 'lpf-1': 900 } }

    // Act
    const kept = readStrudelFlowMachineData(data)
    const code = generateStrudelFlowNodePattern(data, 's("bd")')

    // Assert
    expect(kept).toEqual(data)
    expect(code).toBe('s("bd")')
  })
})
