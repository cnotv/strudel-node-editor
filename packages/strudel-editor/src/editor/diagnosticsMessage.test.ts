import { describe, expect, it } from 'vitest'
import { describeDiagnostics } from './diagnosticsMessage'

const diagnosticAt = (line: number) => ({ from: 0, to: 1, line, message: 'Syntax error' })

describe('describeDiagnostics', () => {
  it('says nothing when nothing is wrong', () => {
    // Act
    const message = describeDiagnostics([], '')

    // Assert
    expect(message).toBe('')
  })

  it('names the line of the first syntax problem', () => {
    // Act
    const message = describeDiagnostics([diagnosticAt(4)], '')

    // Assert
    expect(message).toBe('Line 4: Syntax error')
  })

  it('counts the others', () => {
    // Act
    const message = describeDiagnostics([diagnosticAt(4), diagnosticAt(9), diagnosticAt(9)], '')

    // Assert
    expect(message).toBe('Line 4: Syntax error (and 2 more)')
  })

  it('prefers a syntax problem, which has a position, over the run error', () => {
    // Act
    const message = describeDiagnostics([diagnosticAt(2)], 'x is not defined')

    // Assert
    expect(message).toContain('Line 2')
  })

  it('falls back to the run error when the code parses', () => {
    // Act
    const message = describeDiagnostics([], 'x is not defined')

    // Assert
    expect(message).toBe('x is not defined')
  })
})
