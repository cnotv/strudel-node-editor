import { STRUDEL_DIFF_MAX_CELLS } from './config'
import type { StrudelDiffRow } from './types'

type LineStep = 'same' | 'removed' | 'added'

const countCommonLines = (first: string[], second: string[], fromEnd: boolean): number => {
  const pick = (lines: string[], index: number): string | undefined =>
    lines[fromEnd ? lines.length - 1 - index : index]
  const limit = Math.min(first.length, second.length)
  const mismatch = Array.from({ length: limit }, (_, index) => index).findIndex(
    (index) => pick(first, index) !== pick(second, index)
  )
  return mismatch === -1 ? limit : mismatch
}

// Row i of the table holds, for each j, how many lines the rest of both sides have in common.
const buildCommonLengthTable = (before: string[], after: string[]): number[][] =>
  before.reduceRight<number[][]>(
    (rowsBelow, beforeLine) => {
      const rowBelow = rowsBelow[0]
      const row = after.reduceRight<number[]>(
        (cells, afterLine, afterIndex) => [
          beforeLine === afterLine
            ? rowBelow[afterIndex + 1] + 1
            : Math.max(rowBelow[afterIndex], cells[0]),
          ...cells
        ],
        [0]
      )
      return [row, ...rowsBelow]
    },
    [Array.from({ length: after.length + 1 }, () => 0)]
  )

type LinePair = { before: string[]; after: string[] }
type Position = { beforeIndex: number; afterIndex: number }

const stepsFromTable = (
  lines: LinePair,
  table: number[][],
  { beforeIndex, afterIndex }: Position,
  steps: LineStep[]
): LineStep[] => {
  const { before, after } = lines
  if (beforeIndex === before.length) {
    return [...steps, ...after.slice(afterIndex).map((): LineStep => 'added')]
  }
  if (afterIndex === after.length) {
    return [...steps, ...before.slice(beforeIndex).map((): LineStep => 'removed')]
  }
  if (before[beforeIndex] === after[afterIndex]) {
    return stepsFromTable(
      lines,
      table,
      { beforeIndex: beforeIndex + 1, afterIndex: afterIndex + 1 },
      [...steps, 'same']
    )
  }
  const isRemoval = table[beforeIndex + 1][afterIndex] >= table[beforeIndex][afterIndex + 1]
  return isRemoval
    ? stepsFromTable(lines, table, { beforeIndex: beforeIndex + 1, afterIndex }, [
        ...steps,
        'removed'
      ])
    : stepsFromTable(lines, table, { beforeIndex, afterIndex: afterIndex + 1 }, [...steps, 'added'])
}

const stepsBetween = (before: string[], after: string[]): LineStep[] => {
  if (before.length * after.length > STRUDEL_DIFF_MAX_CELLS) {
    return [...before.map((): LineStep => 'removed'), ...after.map((): LineStep => 'added')]
  }
  return stepsFromTable(
    { before, after },
    buildCommonLengthTable(before, after),
    { beforeIndex: 0, afterIndex: 0 },
    []
  )
}

const sameRows = (lines: string[], firstBefore: number, firstAfter: number): StrudelDiffRow[] =>
  lines.map((text, index) => ({
    kind: 'same',
    beforeNumber: firstBefore + index,
    beforeText: text,
    afterNumber: firstAfter + index,
    afterText: text
  }))

const pairRuns = (
  removedLines: string[],
  addedLines: string[],
  firstBefore: number,
  firstAfter: number
): StrudelDiffRow[] =>
  Array.from({ length: Math.max(removedLines.length, addedLines.length) }, (_, index) => {
    const hasBefore = index < removedLines.length
    const hasAfter = index < addedLines.length
    return {
      kind: hasBefore && hasAfter ? 'changed' : hasBefore ? 'removed' : 'added',
      beforeNumber: hasBefore ? firstBefore + index : null,
      beforeText: removedLines[index] ?? '',
      afterNumber: hasAfter ? firstAfter + index : null,
      afterText: addedLines[index] ?? ''
    }
  })

type StepGroup = { isSame: boolean; removedCount: number; addedCount: number }

const groupSteps = (steps: LineStep[]): StepGroup[] =>
  steps.reduce<StepGroup[]>((groups, step) => {
    const lastGroup = groups[groups.length - 1]
    const removedCount = step === 'removed' ? 1 : 0
    const addedCount = step === 'added' ? 1 : 0
    if (step === 'same') {
      return [...groups, { isSame: true, removedCount: 0, addedCount: 0 }]
    }
    return lastGroup !== undefined && !lastGroup.isSame
      ? [
          ...groups.slice(0, -1),
          {
            isSame: false,
            removedCount: lastGroup.removedCount + removedCount,
            addedCount: lastGroup.addedCount + addedCount
          }
        ]
      : [...groups, { isSame: false, removedCount, addedCount }]
  }, [])

type RowsSoFar = { rows: StrudelDiffRow[]; beforeIndex: number; afterIndex: number }

const rowsOfChangedPart = (
  before: string[],
  after: string[],
  firstBeforeNumber: number,
  firstAfterNumber: number
): StrudelDiffRow[] =>
  groupSteps(stepsBetween(before, after)).reduce<RowsSoFar>(
    ({ rows, beforeIndex, afterIndex }, group) => {
      const removedLines = before.slice(
        beforeIndex,
        beforeIndex + (group.isSame ? 1 : group.removedCount)
      )
      const addedLines = after.slice(afterIndex, afterIndex + (group.isSame ? 1 : group.addedCount))
      return {
        rows: [
          ...rows,
          ...(group.isSame
            ? sameRows(removedLines, firstBeforeNumber + beforeIndex, firstAfterNumber + afterIndex)
            : pairRuns(
                removedLines,
                addedLines,
                firstBeforeNumber + beforeIndex,
                firstAfterNumber + afterIndex
              ))
        ],
        beforeIndex: beforeIndex + removedLines.length,
        afterIndex: afterIndex + addedLines.length
      }
    },
    { rows: [], beforeIndex: 0, afterIndex: 0 }
  ).rows

/**
 * Compares two versions of the code line by line, ready to show side by side. Lines both
 * versions share at the start and the end stay untouched, a run of removed lines beside a run
 * of added ones is shown as changed lines, and the rest stand alone as removed or added.
 * @param beforeCode - the code now
 * @param afterCode - the code it would become
 * @returns one row per line of the comparison, in order
 */
export const diffLines = (beforeCode: string, afterCode: string): StrudelDiffRow[] => {
  const before = beforeCode.split('\n')
  const after = afterCode.split('\n')
  const prefixLength = countCommonLines(before, after, false)
  const middleBefore = before.slice(prefixLength)
  const middleAfter = after.slice(prefixLength)
  const suffixLength = countCommonLines(middleBefore, middleAfter, true)
  const changedBefore = middleBefore.slice(0, middleBefore.length - suffixLength)
  const changedAfter = middleAfter.slice(0, middleAfter.length - suffixLength)

  return [
    ...sameRows(before.slice(0, prefixLength), 1, 1),
    ...rowsOfChangedPart(changedBefore, changedAfter, prefixLength + 1, prefixLength + 1),
    ...sameRows(
      middleBefore.slice(changedBefore.length),
      prefixLength + changedBefore.length + 1,
      prefixLength + changedAfter.length + 1
    )
  ]
}

/**
 * How many lines a comparison adds and removes, counting a changed line as one of each.
 * @param rows - the rows of the comparison
 * @returns the two counts
 */
export const countChangedLines = (
  rows: StrudelDiffRow[]
): { addedCount: number; removedCount: number } => ({
  addedCount: rows.filter((row) => row.afterNumber !== null && row.kind !== 'same').length,
  removedCount: rows.filter((row) => row.beforeNumber !== null && row.kind !== 'same').length
})
