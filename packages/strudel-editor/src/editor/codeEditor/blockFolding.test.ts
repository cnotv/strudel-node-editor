import { javascript } from '@codemirror/lang-javascript'
import { foldable } from '@codemirror/language'
import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { blockFoldingExtension } from './blockFolding'

const stateOf = (code: string): EditorState =>
  EditorState.create({ doc: code, extensions: [javascript(), blockFoldingExtension] })

const foldAtLine = (state: EditorState, lineNumber: number) => {
  const line = state.doc.line(lineNumber)
  return foldable(state, line.from, line.to)
}

describe('blockFoldingExtension', () => {
  const code = '$: stack(\n  s("bd"),\n  s("hh")\n)\n$: s("sd")'

  it('folds a pattern from the end of its first line to the end of its last', () => {
    // Arrange
    const state = stateOf(code)

    // Act
    const range = foldAtLine(state, 1)

    // Assert
    expect(range).toEqual({ from: state.doc.line(1).to, to: state.doc.line(4).to })
  })

  it('does not fold a one-line pattern', () => {
    // Act
    const range = foldAtLine(stateOf(code), 5)

    // Assert
    expect(range).toBeNull()
  })

  it('does not fold the lines inside a pattern as patterns of their own', () => {
    // Act
    const range = foldAtLine(stateOf('$: s("bd")\n  .fast(2)\n  .gain(.5)'), 2)

    // Assert
    expect(range).toBeNull()
  })
})
