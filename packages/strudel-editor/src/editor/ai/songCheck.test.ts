import { describe, expect, it } from 'vitest'
import { describeCodeProblem } from './songCheck'

const KNOWN = ['bd', 'sawtooth', 'rolandtr909_hh', 'gm_epiano1']

describe('describeCodeProblem', () => {
  it.each([
    ['nothing wrong', '', [{ s: 'bd' }, { s: 'sawtooth', note: 'c3' }], ''],
    ['an evaluation error', 'x is not defined', [], 'x is not defined'],
    ['a bank joined to a sample', '', [{ s: 'hh', bank: 'RolandTR909' }], ''],
    ['no sound at all', '', [], ''],
    ['one invented name', '', [{ s: 'bd' }, { s: 'superbass' }], 'Unknown sound: superbass.'],
    [
      'each invented name once',
      '',
      [{ s: 'superbass' }, { s: 'superbass', n: 2 }, { s: 'glassy' }],
      'Unknown sound: superbass, glassy.'
    ],
    ['the error before the names', 'boom', [{ s: 'nope' }], 'boom']
  ])('reports %s', (_label, errorMessage, soundValues, expected) => {
    // Act
    const problem = describeCodeProblem({ errorMessage, soundValues, knownSoundNames: KNOWN })

    // Assert
    expect(problem.startsWith(expected)).toBe(true)
    expect(problem === '').toBe(expected === '')
  })
})
