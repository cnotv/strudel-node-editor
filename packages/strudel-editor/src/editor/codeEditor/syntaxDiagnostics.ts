import { ensureSyntaxTree } from '@codemirror/language'
import { EditorState, StateField } from '@codemirror/state'
import type { Extension } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'
import type { DecorationSet } from '@codemirror/view'
import { STRUDEL_MAX_SYNTAX_DIAGNOSTICS, STRUDEL_SYNTAX_PARSE_TIMEOUT_MS } from '../config'
import type { StrudelCodeDiagnostic } from '../types'

const SYNTAX_ERROR_MESSAGE = 'Syntax error: this code does not parse'

/**
 * Where the parser gave up on the code. A parser reports a missing bracket at the end of the
 * code as an empty span, so a span is widened to one character to have something to underline.
 * @param state - the editor's state, with the JavaScript language loaded
 * @returns each problem with its span, its line and a message, in document order
 */
export const findSyntaxDiagnostics = (state: EditorState): StrudelCodeDiagnostic[] => {
  const tree = ensureSyntaxTree(state, state.doc.length, STRUDEL_SYNTAX_PARSE_TIMEOUT_MS)
  if (tree === null) {
    return []
  }
  const found: StrudelCodeDiagnostic[] = []
  tree.iterate({
    enter: (node) => {
      if (node.type.isError && found.length < STRUDEL_MAX_SYNTAX_DIAGNOSTICS) {
        const documentLength = state.doc.length
        const from = Math.min(node.from, Math.max(documentLength - 1, 0))
        const to = Math.min(Math.max(node.to, from + 1), documentLength)
        found.push({
          from,
          to,
          line: state.doc.lineAt(from).number,
          message: SYNTAX_ERROR_MESSAGE
        })
      }
    }
  })
  return found
}

const areSameDiagnostics = (
  first: StrudelCodeDiagnostic[],
  second: StrudelCodeDiagnostic[]
): boolean =>
  first.length === second.length &&
  first.every(
    (diagnostic, index) =>
      diagnostic.from === second[index].from && diagnostic.to === second[index].to
  )

const buildDecorations = (
  state: EditorState,
  diagnostics: StrudelCodeDiagnostic[]
): DecorationSet =>
  Decoration.set(
    diagnostics.flatMap(({ from, to, line, message }) => [
      Decoration.line({ class: 'cm-strudel-diagnostic-line' }).range(state.doc.line(line).from),
      Decoration.mark({
        class: 'cm-strudel-diagnostic',
        attributes: { title: message }
      }).range(from, to)
    ]),
    true
  )

/**
 * Underlines the code the parser rejects, tints its line, and tells the caller the list whenever
 * it changes, so the editor can say what is wrong and offer a fix.
 * @param onDiagnosticsChange - called with the current problems, empty once the code parses
 * @returns the CodeMirror extension
 */
export const syntaxDiagnosticsExtension = (
  onDiagnosticsChange: (diagnostics: StrudelCodeDiagnostic[]) => void
): Extension => {
  const diagnosticsField = StateField.define<{
    diagnostics: StrudelCodeDiagnostic[]
    decorations: DecorationSet
  }>({
    create: (state) => {
      const diagnostics = findSyntaxDiagnostics(state)
      return { diagnostics, decorations: buildDecorations(state, diagnostics) }
    },
    update: (previous, transaction) => {
      if (!transaction.docChanged) {
        return previous
      }
      const diagnostics = findSyntaxDiagnostics(transaction.state)
      return {
        diagnostics,
        decorations: buildDecorations(transaction.state, diagnostics)
      }
    },
    provide: (field) => EditorView.decorations.from(field, (value) => value.decorations)
  })
  return [
    diagnosticsField,
    EditorView.updateListener.of((update) => {
      const before = update.startState.field(diagnosticsField).diagnostics
      const after = update.state.field(diagnosticsField).diagnostics
      if (!areSameDiagnostics(before, after)) {
        onDiagnosticsChange(after)
      }
    }),
    EditorView.theme({
      '.cm-strudel-diagnostic': {
        textDecoration: 'underline wavy var(--color-destructive)',
        textUnderlineOffset: '0.2em'
      },
      '.cm-strudel-diagnostic-line': {
        boxShadow: 'inset 2px 0 var(--color-destructive)'
      }
    })
  ]
}
