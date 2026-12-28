import type { StrudelFlowArrangeCell, StrudelFlowArrangeElement, StrudelFlowNode } from './types'

const SILENCE = 'silence'
const SILENT_PATTERNS = new Set([SILENCE, '~', ''])

/**
 * Whether a section of an arrange call plays nothing.
 * @param pattern - a section's pattern code
 * @returns true for `silence`, `~` or an empty pattern
 */
export const isStrudelFlowArrangeSilent = (pattern: string): boolean =>
  SILENT_PATTERNS.has(pattern.trim())

const sameCells = (first: StrudelFlowArrangeCell[], second: StrudelFlowArrangeCell[]): boolean =>
  first.length === second.length &&
  first.every(
    (cell, index) => cell.part === second[index]?.part && cell.calls === second[index]?.calls
  )

const byPart = (first: StrudelFlowArrangeCell, second: StrudelFlowArrangeCell): number =>
  first.part - second.part

/**
 * Reads the sections of an arrange call as the parts that play in every cycle.
 * @param sections - each section's cycle count and the parts it stacks
 * @returns the parts in order of first appearance, and for each cycle the cells that play
 */
export const readStrudelFlowArrangeSequence = (
  sections: { cycles: number; elements: StrudelFlowArrangeElement[] }[]
): { parts: string[]; names: string[]; sequence: StrudelFlowArrangeCell[][] } => {
  const playing = (elements: StrudelFlowArrangeElement[]): StrudelFlowArrangeElement[] =>
    elements
      .map((element) => ({ ...element, pattern: element.pattern.trim() }))
      .filter(({ pattern }) => !isStrudelFlowArrangeSilent(pattern))
  const parts = [
    ...new Set(sections.flatMap(({ elements }) => playing(elements).map(({ pattern }) => pattern)))
  ]
  const allElements = sections.flatMap(({ elements }) => playing(elements))
  return {
    parts,
    names: parts.map((part) => allElements.find(({ pattern }) => pattern === part)?.name ?? ''),
    sequence: sections.flatMap(({ cycles, elements }) =>
      Array.from({ length: cycles }, () =>
        playing(elements)
          .map(({ pattern, calls }) => ({ part: parts.indexOf(pattern), calls }))
          .sort(byPart)
      )
    )
  }
}

/**
 * Finds the cell a part plays in one cycle.
 * @param cycle - the cells playing in that cycle
 * @param part - the part's place among the cables
 * @returns the cell, or undefined while the part sits out the cycle
 */
export const findStrudelFlowArrangeCell = (
  cycle: StrudelFlowArrangeCell[],
  part: number
): StrudelFlowArrangeCell | undefined => cycle.find((cell) => cell.part === part)

/**
 * Joins runs of cycles that play the same cells into sections.
 * @param sequence - the cells playing in each cycle
 * @returns the fewest sections that play the same cycles
 */
export const compressStrudelFlowArrange = (
  sequence: StrudelFlowArrangeCell[][]
): { cycles: number; cells: StrudelFlowArrangeCell[] }[] =>
  sequence.reduce<{ cycles: number; cells: StrudelFlowArrangeCell[] }[]>((sections, cells) => {
    const last = sections.at(-1)
    return last !== undefined && sameCells(last.cells, cells)
      ? [...sections.slice(0, -1), { ...last, cycles: last.cycles + 1 }]
      : [...sections, { cycles: 1, cells }]
  }, [])

/**
 * Plays a part in a cycle, or stops it when it already plays there. Other parts keep playing.
 * @param sequence - the cells playing in each cycle
 * @param part - the part to switch
 * @param cycle - the cycle to switch it in
 * @returns the sequence with that cycle changed
 */
export const toggleStrudelFlowArrangeCycle = (
  sequence: StrudelFlowArrangeCell[][],
  part: number,
  cycle: number
): StrudelFlowArrangeCell[][] =>
  sequence.map((playing, index) => {
    if (index !== cycle) {
      return playing
    }
    return playing.some((cell) => cell.part === part)
      ? playing.filter((cell) => cell.part !== part)
      : [...playing, { part, calls: '' }].sort(byPart)
  })

/**
 * Gives an arrangement more or fewer cycles.
 * @param sequence - the cells playing in each cycle
 * @param length - how many cycles it should span
 * @returns the sequence cut at that length, or padded with silent cycles
 */
export const resizeStrudelFlowArrange = (
  sequence: StrudelFlowArrangeCell[][],
  length: number
): StrudelFlowArrangeCell[][] => Array.from({ length }, (_, cycle) => sequence[cycle] ?? [])

const writeSectionPattern = (cells: StrudelFlowArrangeCell[], partPatterns: string[]): string => {
  const patterns = cells.flatMap(({ part, calls }) => {
    const pattern = partPatterns[part]
    return pattern === undefined ? [] : [`${pattern}${calls}`]
  })
  if (patterns.length === 0) {
    return SILENCE
  }
  return patterns.length === 1 ? (patterns[0] ?? SILENCE) : `stack(${patterns.join(', ')})`
}

/**
 * Writes an arrangement as an `arrange(...)` call; a section with several parts stacks them.
 * @param sequence - the cells playing in each cycle
 * @param partPatterns - the code of each part, in cable order
 * @returns the call, or `silence` when no cycle plays a part that exists
 */
export const writeStrudelFlowArrange = (
  sequence: StrudelFlowArrangeCell[][],
  partPatterns: string[]
): string => {
  const sections = compressStrudelFlowArrange(sequence).map(
    ({ cycles, cells }) => `[${cycles}, ${writeSectionPattern(cells, partPatterns)}]`
  )
  return sections.every((section) => section.endsWith(`${SILENCE}]`))
    ? SILENCE
    : `arrange(${sections.join(', ')})`
}

const comparePosition = (first: StrudelFlowNode, second: StrudelFlowNode): number =>
  first.position.y - second.position.y || first.position.x - second.position.x

/**
 * Puts the nodes feeding an arrangement in part order: top to bottom, then left to right.
 * @param sources - the nodes cabled into the Arrange node
 * @returns the same nodes, one per part
 */
export const orderStrudelFlowArrangeParts = (sources: StrudelFlowNode[]): StrudelFlowNode[] =>
  [...sources].sort(comparePosition)

/**
 * How many lanes the node cabled into an Arrange node gives it: a Beats node set to separate its
 * drums gives one for each, anything else gives one.
 * @param source - the node at the end of the cable
 * @returns the lane count
 */
export const countStrudelFlowArrangeLanes = (source: StrudelFlowNode): number =>
  source.data.kind === 'beats' && source.data.separateLanes === true
    ? Math.max(1, source.data.rows.length)
    : 1
