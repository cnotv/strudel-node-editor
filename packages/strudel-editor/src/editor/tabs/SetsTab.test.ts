import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { BUILT_IN_MACHINES, createStrudelFlowMachineData } from '@webgamekit/strudel-flow'
import SetsTab from './SetsTab.vue'
import { userSets } from '../sets/userSets'
import { useToasts } from '../useToasts'

describe('SetsTab', () => {
  it('lists every built-in machine with its description', () => {
    // Arrange
    const wrapper = mount(SetsTab)

    // Act
    const names = wrapper.findAll('.sets-tab__machine-name').map((name) => name.text())

    // Assert
    expect(names).toEqual(BUILT_IN_MACHINES.map((machine) => machine.name))
  })

  it('asks to add the machine to the canvas with its own settings', async () => {
    // Arrange
    const wrapper = mount(SetsTab)
    const [firstMachine] = BUILT_IN_MACHINES

    // Act
    await wrapper.get(`button[aria-label="Add ${firstMachine.name} machine"]`).trigger('click')

    // Assert
    expect(wrapper.emitted('addNode')).toEqual([
      ['machine', expect.objectContaining({ kind: 'machine', machineId: firstMachine.id })]
    ])
  })

  it('narrows the list to the machines that match the search', async () => {
    // Arrange
    const wrapper = mount(SetsTab)
    const [firstMachine] = BUILT_IN_MACHINES

    // Act
    await wrapper.get('input[aria-label="Search machines"]').setValue(firstMachine.name)
    const names = wrapper.findAll('.sets-tab__machine-name').map((name) => name.text())

    // Assert
    expect(names).toContain(firstMachine.name)
    expect(names.length).toBeLessThanOrEqual(BUILT_IN_MACHINES.length)
  })

  it('says so when no machine matches', async () => {
    // Arrange
    const wrapper = mount(SetsTab)

    // Act
    await wrapper.get('input[aria-label="Search machines"]').setValue('zzzz-nothing')

    // Assert
    expect(wrapper.get('[role="status"]').text()).toContain('No machine matches')
  })

  describe('my sets', () => {
    afterEach(() => {
      userSets.machines.value.forEach((machine) => userSets.deleteMachine(machine.id))
      userSets.racks.value.forEach((rack) => userSets.deleteRack(rack.id))
    })

    const buildMachine = async (wrapper: ReturnType<typeof mount>, name: string) => {
      await wrapper.get('button:not([aria-label])').trigger('click')
      await wrapper.get('input[aria-label="Machine name"]').setValue(name)
      await wrapper.get('input[aria-label="Search functions"]').setValue('lpf')
      await wrapper.get('button[aria-label="Add lpf"]').trigger('click')
      await wrapper.get('form.machine-builder__form').trigger('submit')
    }

    it('builds a machine, lists it under My sets and adds it to the canvas', async () => {
      // Arrange
      const wrapper = mount(SetsTab)

      // Act
      await buildMachine(wrapper, 'My lead')
      await wrapper.get('button[aria-label="Add My lead machine"]').trigger('click')

      // Assert
      expect(wrapper.text()).toContain('My sets')
      expect(wrapper.emitted('addNode')).toEqual([
        ['machine', expect.objectContaining({ machineId: 'user-my-lead' })]
      ])
    })

    it('does not save a machine with no function', async () => {
      // Arrange
      const wrapper = mount(SetsTab)
      await wrapper.get('button:not([aria-label])').trigger('click')
      await wrapper.get('input[aria-label="Machine name"]').setValue('Empty')

      // Act
      await wrapper.get('form.machine-builder__form').trigger('submit')

      // Assert
      expect(userSets.machines.value).toEqual([])
      expect(wrapper.text()).toContain('Add at least one function.')
    })

    it('removes a machine when it is deleted', async () => {
      // Arrange
      const wrapper = mount(SetsTab)
      await buildMachine(wrapper, 'My lead')

      // Act
      await wrapper.get('button[aria-label="Delete My lead"]').trigger('click')

      // Assert
      expect(wrapper.text()).not.toContain('My sets')
    })

    it('asks to place a saved rack', async () => {
      // Arrange
      userSets.saveRack(
        'Dub',
        [
          {
            id: 'machine-1',
            type: 'strudel',
            position: { x: 0, y: 0 },
            data: createStrudelFlowMachineData('delay')
          },
          {
            id: 'machine-2',
            type: 'strudel',
            position: { x: 300, y: 0 },
            data: createStrudelFlowMachineData('space')
          }
        ],
        [{ id: 'machine-1-machine-2', source: 'machine-1', target: 'machine-2' }],
        ['machine-1', 'machine-2']
      )
      const wrapper = mount(SetsTab)

      // Act
      await wrapper.get('button[aria-label="Add Dub rack"]').trigger('click')

      // Assert
      expect(wrapper.emitted('addRack')?.[0]?.[0]).toEqual(
        expect.objectContaining({
          name: 'Dub',
          edges: [expect.objectContaining({ source: 'machine-1' })]
        })
      )
    })

    it('says why a file is refused and keeps what it had', async () => {
      // Arrange
      const wrapper = mount(SetsTab)
      const file = new File(['{"hello":1}'], 'set.json', { type: 'application/json' })
      const input = wrapper.get('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: [file] })

      // Act
      await input.trigger('change')
      await vi.waitFor(() => expect(wrapper.find('[role="alert"]').exists()).toBe(true))

      // Assert
      expect(wrapper.get('[role="alert"]').text()).toContain('not a Strudel set file')
    })
  })

  it('toasts a successful import so it shows outside the Sets panel too', async () => {
    // Arrange
    vi.spyOn(userSets, 'importSets').mockReturnValue({ ok: true, machineCount: 2, rackCount: 1 })
    const wrapper = mount(SetsTab)
    const input = wrapper.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['{}'], 'set.json', { type: 'application/json' })]
    })

    // Act
    await input.trigger('change')
    await vi.waitFor(() => expect(useToasts().toasts.value).toHaveLength(1))

    // Assert
    expect(useToasts().toasts.value[0].message).toBe('Imported 2 machines and 1 rack.')
  })
})

describe('SetsTab panel surface', () => {
  it('leaves the panel background to the sidebar so it matches the other tabs', async () => {
    // Arrange
    const { readFileSync } = await import('node:fs')
    const source = readFileSync(
      `${process.cwd()}/packages/strudel-editor/src/editor/tabs/SetsTab.vue`,
      'utf8'
    )

    // Act
    const [, panelRule] = source.match(/\.sets-tab {([^}]*)}/) ?? []

    // Assert
    expect(panelRule).not.toMatch(/background|color:/)
  })
})
