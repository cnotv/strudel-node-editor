import { beforeEach, describe, expect, it } from 'vitest'
import { createUserSets } from './createUserSets'
import { addDraftKnob, createBlankMachineDraft } from './machineDraft'
import { findMachineOrNull } from '../machines/findMachine'
import { createStrudelFlowMachineData } from '../machines/machineNodeData'
import { setUserMachines } from '../machines/machineRegistry'
import { STRUDEL_FLOW_USER_SETS_STORAGE_KEY } from '../config'

const KNOWN = new Set(['lpf', 'lpq', 'gain'])
const draftNamed = (name: string) => ({
  ...addDraftKnob(createBlankMachineDraft(), 'lpf'),
  name
})

describe('createUserSets', () => {
  beforeEach(() => {
    localStorage.clear()
    setUserMachines([])
  })

  it('keeps a saved machine, makes it findable and remembers it across a reload', () => {
    // Arrange
    const sets = createUserSets(KNOWN)

    // Act
    const saved = sets.saveMachine(draftNamed('My lead'))
    const reloaded = createUserSets(KNOWN)

    // Assert
    expect(saved).toEqual({ ok: true, machineId: 'user-my-lead' })
    expect(findMachineOrNull('user-my-lead')?.name).toBe('My lead')
    expect(reloaded.machines.value.map((machine) => machine.id)).toEqual(['user-my-lead'])
    expect(createStrudelFlowMachineData('user-my-lead').values).toEqual({ 'lpf-1': 0.5 })
  })

  it('returns the problems instead of saving an unfinished machine', () => {
    // Arrange
    const sets = createUserSets(KNOWN)

    // Act
    const saved = sets.saveMachine(createBlankMachineDraft())

    // Assert
    expect(saved.ok).toBe(false)
    expect(sets.machines.value).toEqual([])
  })

  it('saves an edit over the same machine instead of adding another', () => {
    // Arrange
    const sets = createUserSets(KNOWN)
    sets.saveMachine(draftNamed('My lead'))

    // Act
    sets.saveMachine({ ...draftNamed('My lead renamed'), editingId: 'user-my-lead' })

    // Assert
    expect(sets.machines.value.map((machine) => machine.name)).toEqual(['My lead renamed'])
  })

  it('forgets a deleted machine', () => {
    // Arrange
    const sets = createUserSets(KNOWN)
    sets.saveMachine(draftNamed('My lead'))

    // Act
    sets.deleteMachine('user-my-lead')

    // Assert
    expect(findMachineOrNull('user-my-lead')).toBeNull()
    expect(
      JSON.parse(localStorage.getItem(STRUDEL_FLOW_USER_SETS_STORAGE_KEY) ?? '{}').machines
    ).toEqual([])
  })

  it('imports an exported machine under a new id when the id is taken', () => {
    // Arrange
    const sets = createUserSets(KNOWN)
    sets.saveMachine(draftNamed('My lead'))
    const file = sets.exportSets(['user-my-lead'], [])

    // Act
    const result = sets.importSets(file)

    // Assert
    expect(result).toEqual({ ok: true, machineCount: 1, rackCount: 0 })
    expect(sets.machines.value.map((machine) => machine.id)).toEqual([
      'user-my-lead',
      'user-my-lead-2'
    ])
  })

  it('refuses a file that is not a set and keeps what it had', () => {
    // Arrange
    const sets = createUserSets(KNOWN)
    sets.saveMachine(draftNamed('My lead'))

    // Act
    const result = sets.importSets('{"hello":1}')

    // Assert
    expect(result.ok).toBe(false)
    expect(sets.machines.value).toHaveLength(1)
  })

  it('starts empty when storage holds something that is not sets', () => {
    // Arrange
    localStorage.setItem(STRUDEL_FLOW_USER_SETS_STORAGE_KEY, '{not json')

    // Act
    const sets = createUserSets(KNOWN)

    // Assert
    expect(sets.machines.value).toEqual([])
    expect(sets.racks.value).toEqual([])
  })
})
