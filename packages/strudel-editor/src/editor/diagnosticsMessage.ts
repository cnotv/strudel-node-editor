import type { StrudelCodeDiagnostic } from './types'

/**
 * The one line the problem bar shows. A syntax problem has a position and is named by its line;
 * a failed run has only the message the engine gave.
 * @param diagnostics - the syntax problems the parser found, first in the document first
 * @param evaluationError - what the last run reported, or empty
 * @returns the line to show, or empty when nothing is wrong
 */
export const describeDiagnostics = (
  diagnostics: StrudelCodeDiagnostic[],
  evaluationError: string
): string => {
  if (diagnostics.length > 0) {
    const others = diagnostics.length - 1
    const suffix = others > 0 ? ` (and ${others} more)` : ''
    return `Line ${diagnostics[0].line}: ${diagnostics[0].message}${suffix}`
  }
  return evaluationError
}
