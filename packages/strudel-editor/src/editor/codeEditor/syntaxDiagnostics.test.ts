import { javascript } from '@codemirror/lang-javascript'
import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { describe, expect, it, vi } from 'vitest'
import { findSyntaxDiagnostics, syntaxDiagnosticsExtension } from './syntaxDiagnostics'

const stateOf = (code: string): EditorState =>
  EditorState.create({ doc: code, extensions: [javascript()] })

describe('findSyntaxDiagnostics', () => {
  it('finds nothing in code that parses', () => {
    // Act
    const diagnostics = findSyntaxDiagnostics(stateOf('$: s("bd sd").fast(2)\n'))

    // Assert
    expect(diagnostics).toEqual([])
  })

  it('points at the line where the code stops parsing', () => {
    // Arrange
    const code = 'setcpm(120)\n$: s("bd sd").fast(\n$: note("c3")\n'

    // Act
    const diagnostics = findSyntaxDiagnostics(stateOf(code))

    // Assert
    expect(diagnostics.length).toBeGreaterThan(0)
    expect(diagnostics[0].line).toBeGreaterThanOrEqual(2)
    expect(diagnostics[0].message).toContain('Syntax error')
  })

  it('gives a missing closing bracket at the very end a span to underline', () => {
    // Arrange
    const code = 's("bd").fast(2'

    // Act
    const [diagnostic] = findSyntaxDiagnostics(stateOf(code))

    // Assert
    expect(diagnostic.to).toBeGreaterThan(diagnostic.from)
    expect(diagnostic.to).toBeLessThanOrEqual(code.length)
  })

  it('stops at the most it reports', () => {
    // Arrange
    const code = Array.from({ length: 60 }, () => ')').join('\n')

    // Act
    const diagnostics = findSyntaxDiagnostics(stateOf(code))

    // Assert
    expect(diagnostics.length).toBeLessThanOrEqual(20)
  })
})

describe('syntaxDiagnosticsExtension', () => {
  it('reports when typing breaks the code and again when it is fixed', () => {
    // Arrange
    const onDiagnosticsChange = vi.fn()
    const view = new EditorView({
      state: EditorState.create({
        doc: 's("bd")',
        extensions: [javascript(), syntaxDiagnosticsExtension(onDiagnosticsChange)]
      }),
      parent: document.body
    })

    // Act
    view.dispatch({ changes: { from: 7, insert: '.fast(' } })
    const brokenCalls = onDiagnosticsChange.mock.calls.length
    view.dispatch({ changes: { from: view.state.doc.length, insert: '2)' } })
    const lastReport = onDiagnosticsChange.mock.calls.at(-1)?.[0]
    view.destroy()

    // Assert
    expect(brokenCalls).toBe(1)
    expect(onDiagnosticsChange.mock.calls[0][0].length).toBeGreaterThan(0)
    expect(lastReport).toEqual([])
  })
})
