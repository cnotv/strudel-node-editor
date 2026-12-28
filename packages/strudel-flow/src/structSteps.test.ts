import { describe, expect, it } from 'vitest'
import {
  readStrudelFlowStructRepeat,
  readStrudelFlowStructSteps,
  writeStrudelFlowStructRepeat,
  writeStrudelFlowStructSteps
} from './structSteps'

describe('struct steps', () => {
  it('reads a run of hits and rests into switches', () => {
    expect(readStrudelFlowStructSteps('"x ~ x x ~ x x ~"')).toEqual([
      true,
      false,
      true,
      true,
      false,
      true,
      true,
      false
    ])
  })

  it.each(['"x(3,8)"', '"x*2 ~"', 'rhythm', '"x ~ x x ~ x x ~ x ~ x x ~ x x ~ x"'])(
    'leaves %s to the text field',
    (argument) => {
      expect(readStrudelFlowStructSteps(argument)).toBeNull()
    }
  )

  it('writes switches back as the same text', () => {
    expect(writeStrudelFlowStructSteps([true, false, true, true])).toBe('"x ~ x x"')
  })
})

describe('struct repeats', () => {
  it('reads a bracketed group repeated a number of times', () => {
    expect(readStrudelFlowStructRepeat('"[~ x x x]*4"')).toEqual({
      steps: [false, true, true, true],
      repeat: 4
    })
  })

  it('reads a plain run as one repeat', () => {
    expect(readStrudelFlowStructRepeat('"x ~"')).toEqual({ steps: [true, false], repeat: 1 })
  })

  it('leaves richer patterns to the text field', () => {
    expect(readStrudelFlowStructRepeat('"[x(3,8)]*2"')).toBeNull()
  })

  it.each([
    [[false, true, true, true], 4, '"[~ x x x]*4"'],
    [[true, false], 1, '"x ~"']
  ])('writes steps %j repeated %d times as %s', (steps, repeat, expected) => {
    expect(writeStrudelFlowStructRepeat(steps, repeat)).toBe(expected)
  })
})
