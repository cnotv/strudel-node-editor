import { describe, expect, it, vi } from 'vitest'
import { buildNodeJumpCommands } from './nodeJumpCommands'
import type { StrudelFlowNode, StrudelFlowPartPanelNode } from '../types'

const slowNode: StrudelFlowNode = {
  id: 'slow-1',
  type: 'strudel',
  position: { x: 0, y: 0 },
  data: { kind: 'slow', amount: 2 }
}

const functionNode: StrudelFlowNode = {
  id: 'fn-1',
  type: 'strudel',
  position: { x: 0, y: 0 },
  data: { kind: 'function', name: 'lpf', parameters: [] }
}

const panelNode: StrudelFlowPartPanelNode = {
  id: 'panel-1',
  type: 'partPanel',
  position: { x: 0, y: 0 },
  data: {
    kind: 'partPanel',
    group: {
      id: 'g',
      name: 'Bass',
      tailId: 't',
      arrangeId: 'a',
      memberIds: [],
      titles: [],
      laneNames: []
    },
    members: []
  }
}

describe('buildNodeJumpCommands', () => {
  it('lists a command per node, naming the kind only where the title does not, in canvas order', () => {
    const commands = buildNodeJumpCommands([slowNode, functionNode, panelNode], () => undefined)

    expect(commands.map(({ id, title, detail }) => ({ id, title, detail }))).toEqual([
      { id: 'node:slow-1', title: 'Slow', detail: undefined },
      { id: 'node:fn-1', title: 'lpf', detail: 'Function' },
      { id: 'node:panel-1', title: 'Bass', detail: 'Part' }
    ])
  })

  it('lists a renamed node under the name the user gave it', () => {
    const renamed: StrudelFlowNode = {
      ...slowNode,
      data: { kind: 'slow', amount: 2, label: 'Half' }
    }

    const [command] = buildNodeJumpCommands([renamed], () => undefined)

    expect(command.title).toBe('Half')
  })

  it('frames the node when its command runs', () => {
    const focusNode = vi.fn()
    const [command] = buildNodeJumpCommands([slowNode], focusNode)

    command?.run()

    expect(focusNode).toHaveBeenCalledWith('slow-1')
  })
})
