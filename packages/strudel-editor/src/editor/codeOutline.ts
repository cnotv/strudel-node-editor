import { STRUDEL_OUTLINE_LABEL_MAX_LENGTH } from './config'
import type { StrudelCodeBlock } from './types'

const BLOCK_START = /^(_?)(\$|[A-Za-z]\w*)\s*:(?!:)/
// A statement of its own that follows a pattern without a blank line between them.
const STATEMENT_START = /^(const|let|var|setcpm|setcps|samples|await|import)\b/

const readLabel = (name: string, lines: string[], startIndex: number): string => {
  if (name !== '$') {
    return name
  }
  const sameLine = lines[startIndex].replace(BLOCK_START, '').trim()
  const code = sameLine.length > 0 ? sameLine : (lines[startIndex + 1]?.trim() ?? '')
  const trimmed = code.slice(0, STRUDEL_OUTLINE_LABEL_MAX_LENGTH)
  return trimmed.length > 0 ? trimmed : '$'
}

const isBlockEnd = (line: string): boolean =>
  line.trim().length === 0 || BLOCK_START.test(line) || STATEMENT_START.test(line)

const findBlockEndIndex = (lines: string[], startIndex: number): number => {
  const nextEndIndex = lines.findIndex((line, index) => index > startIndex && isBlockEnd(line))
  return (nextEndIndex === -1 ? lines.length : nextEndIndex) - 1
}

/**
 * The patterns in a piece of code, in the order they appear. A pattern starts at a `$:` or
 * `name:` with nothing before it on the line, and runs to the next blank line, pattern or
 * statement, so a stack spread over many lines is one block.
 * @param code - the song's code
 * @returns the blocks, empty when the code has none
 */
export const readCodeBlocks = (code: string): StrudelCodeBlock[] => {
  const lines = code.split('\n')
  const lineOffsets = lines.reduce<number[]>(
    (offsets, line, index) => [
      ...offsets,
      index === 0 ? 0 : offsets[index - 1] + lines[index - 1].length + 1
    ],
    []
  )
  return lines.flatMap((line, startIndex) => {
    const match = BLOCK_START.exec(line)
    if (match === null) {
      return []
    }
    const endIndex = findBlockEndIndex(lines, startIndex)
    return [
      {
        label: readLabel(match[2], lines, startIndex),
        startLine: startIndex + 1,
        endLine: endIndex + 1,
        from: lineOffsets[startIndex],
        to: lineOffsets[endIndex] + lines[endIndex].length,
        isMuted: match[1] === '_'
      }
    ]
  })
}

/**
 * The code with one block muted or unmuted. Strudel plays a block whose name starts with an
 * underscore as silence, so only that one character changes.
 * @param code - the song's code
 * @param block - the block to flip
 * @returns the new code
 */
export const toggleBlockMute = (code: string, block: StrudelCodeBlock): string =>
  block.isMuted
    ? `${code.slice(0, block.from)}${code.slice(block.from + 1)}`
    : `${code.slice(0, block.from)}_${code.slice(block.from)}`
