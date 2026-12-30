import { describe, expect, it } from 'vitest'
import { countLogLevels, filterLogEntries } from './consoleFilter'
import type { StrudelLogEntry } from './types'

const logEntries: StrudelLogEntry[] = [
  { id: 1, message: 'Sound loaded: bd', level: 'info' },
  { id: 2, message: 'Slow pattern', level: 'warn' },
  { id: 3, message: 'Line 4: missing parenthesis', level: 'error' },
  { id: 4, message: 'Sound loaded: sd', level: 'info' }
]

describe('filterLogEntries', () => {
  it('keeps every line when nothing is hidden and the search is blank', () => {
    // Act
    const shown = filterLogEntries(logEntries, [], '  ')

    // Assert
    expect(shown).toEqual(logEntries)
  })

  it.each([
    [['info'], [2, 3]],
    [
      ['warn', 'error'],
      [1, 4]
    ],
    [['info', 'warn', 'error'], []]
  ] as const)('hides the levels switched off: %j', (hiddenLevels, expectedIds) => {
    // Act
    const shown = filterLogEntries(logEntries, [...hiddenLevels], '')

    // Assert
    expect(shown.map(({ id }) => id)).toEqual(expectedIds)
  })

  it('matches the search in any case', () => {
    // Act
    const shown = filterLogEntries(logEntries, [], 'SOUND')

    // Assert
    expect(shown.map(({ id }) => id)).toEqual([1, 4])
  })

  it('applies the level and the search together', () => {
    // Act
    const shown = filterLogEntries(logEntries, ['info'], 'line')

    // Assert
    expect(shown.map(({ id }) => id)).toEqual([3])
  })
})

describe('countLogLevels', () => {
  it('counts the lines of each level', () => {
    // Act
    const counts = countLogLevels(logEntries)

    // Assert
    expect(counts).toEqual({ info: 2, warn: 1, error: 1 })
  })

  it('counts nothing for an empty log', () => {
    // Act
    const counts = countLogLevels([])

    // Assert
    expect(counts).toEqual({ info: 0, warn: 0, error: 0 })
  })
})
