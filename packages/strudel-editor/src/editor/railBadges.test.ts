import { describe, expect, it } from 'vitest'
import { readRailBadges } from './railBadges'
import type { StrudelLogEntry, StrudelLogLevel } from './types'

const logEntriesOf = (levels: StrudelLogLevel[]): StrudelLogEntry[] =>
  levels.map((level, entryIndex) => ({ id: entryIndex, level, message: 'x' }))

describe('readRailBadges', () => {
  it('has no badge when there is nothing to report', () => {
    // Act
    const badges = readRailBadges(logEntriesOf(['info', 'warn']), 0)

    // Assert
    expect(badges).toEqual({})
  })

  it('counts only the errors on the console badge', () => {
    // Act
    const badges = readRailBadges(logEntriesOf(['info', 'error', 'warn', 'error']), 0)

    // Assert
    expect(badges.console).toEqual({ text: '2', description: '2 errors' })
  })

  it('describes a single error and a single hint in the singular', () => {
    // Act
    const badges = readRailBadges(logEntriesOf(['error']), 1)

    // Assert
    expect(badges.console?.description).toBe('1 error')
    expect(badges.hints).toEqual({ text: '1', description: '1 hint' })
  })

  it('shows 9+ past nine', () => {
    // Act
    const badges = readRailBadges(logEntriesOf(Array.from({ length: 12 }, () => 'error')), 30)

    // Assert
    expect(badges.console?.text).toBe('9+')
    expect(badges.hints?.text).toBe('9+')
  })
})
