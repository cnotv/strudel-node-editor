import { codeFolding, foldGutter, foldKeymap, foldService } from '@codemirror/language'
import type { Text } from '@codemirror/state'
import { keymap } from '@codemirror/view'
import type { Extension } from '@codemirror/state'
import { readCodeBlocks } from '../codeOutline'
import type { StrudelCodeBlock } from '../types'

// A gutter asks about every visible line, and the document does not change between asks.
const blocksByDocument = new WeakMap<Text, StrudelCodeBlock[]>()

const readBlocksOf = (document: Text): StrudelCodeBlock[] => {
  const known = blocksByDocument.get(document)
  if (known !== undefined) {
    return known
  }
  const blocks = readCodeBlocks(document.toString())
  blocksByDocument.set(document, blocks)
  return blocks
}

/**
 * Folding for a pattern: from the end of its first line to the end of its last, so the `$:`
 * line stays on screen as the title of what is hidden.
 */
const blockFoldService = foldService.of((state, lineStart, lineEnd) => {
  const block = readBlocksOf(state.doc).find((candidate) => candidate.from === lineStart)
  return block === undefined || block.to <= lineEnd ? null : { from: lineEnd, to: block.to }
})

/** Fold markers in the gutter, and Ctrl+Shift+[ and ] to fold and unfold at the cursor. */
export const blockFoldingExtension: Extension[] = [
  codeFolding({ placeholderText: '...' }),
  blockFoldService,
  foldGutter({ openText: '\u25be', closedText: '\u25b8' }),
  keymap.of(foldKeymap)
]
