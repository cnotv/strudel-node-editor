import type { StrudelFlowNode } from './types'

const SILENCE = 'silence'
const SILENT_PATTERNS = new Set([SILENCE, '~', ''])

/**
 * Whether a section of an arrange call plays nothing.
 * @param pattern - a section's pattern code
 * @returns true for `silence`, `~` or an empty pattern
 */
export const isStrudelFlowArrangeSilent = (pattern: string): boolean =>
  SILENT_PATTERNS.has(pattern.trim())

const sameParts = (first: number[], second: number[]): boolean =>
  first.length === second.length && first.every((part, index) => part === second[index])

/**
 * Reads the sections of an arrange call as the set of parts that play in every cycle.
 * @param sections - each section's cycle count and the pattern code of each part it stacks
 * @returns the parts in order of first appearance, and for each cycle the parts that play
 */
export const readStrudelFlowArrangeSequence = (
  sections: { cycles: number; patterns: string[] }[]
): { parts: string[]; sequence: number[][] } => {
  const playing = (patterns: string[]): string[] =>
    patterns
      .map((pattern) => pattern.trim())
      .filter((pattern) => !isStrudelFlowArrangeSilent(pattern))
  const parts = [...new Set(sections.flatMap(({ patterns }) => playing(patterns)))]
  return {
    parts,
    sequence: sections.flatMap(({ cycles, patterns }) =>
      Array.from({ length: cycles }, () =>
        [...new Set(playing(patterns).map((pattern) => parts.indexOf(pattern)))].sort(
          (first, second) => first - second
        )
      )
    )
  }
}

/**
 * Joins runs of cycles that play the same parts into sections.
 * @param sequence - the parts playing in each cycle
 * @returns the fewest sections that play the same cycles
 */
export const compressStrudelFlowArrange = (
  sequence: number[][]
): { cycles: number; parts: number[] }[] =>
  sequence.reduce<{ cycles: number; parts: number[] }[]>((sections, parts) => {
    const last = sections.at(-1)
    return last !== undefined && sameParts(last.parts, parts)
      ? [...sections.slice(0, -1), { ...last, cycles: last.cycles + 1 }]
      : [...sections, { cycles: 1, parts }]
  }, [])

/**
 * Plays a part in a cycle, or stops it when it already plays there. Other parts keep playing.
 * @param sequence - the parts playing in each cycle
 * @param part - the part to switch
 * @param cycle - the cycle to switch it in
 * @returns the sequence with that cycle changed
 */
export const toggleStrudelFlowArrangeCycle = (
  sequence: number[][],
  part: number,
  cycle: number
): number[][] =>
  sequence.map((playing, index) => {
    if (index !== cycle) {
      return playing
    }
    return playing.includes(part)
      ? playing.filter((candidate) => candidate !== part)
      : [...playing, part].sort((first, second) => first - second)
  })

/**
 * Gives an arrangement more or fewer cycles.
 * @param sequence - the parts playing in each cycle
 * @param length - how many cycles it should span
 * @returns the sequence cut at that length, or padded with silent cycles
 */
export const resizeStrudelFlowArrange = (sequence: number[][], length: number): number[][] =>
  Array.from({ length }, (_, cycle) => sequence[cycle] ?? [])

const writeSectionPattern = (parts: number[], partPatterns: string[]): string => {
  const patterns = parts.flatMap((part) => partPatterns[part] ?? [])
  if (patterns.length === 0) {
    return SILENCE
  }
  return patterns.length === 1 ? (patterns[0] ?? SILENCE) : `stack(${patterns.join(', ')})`
}

/**
 * Writes an arrangement as an `arrange(...)` call; a section with several parts stacks them.
 * @param sequence - the parts playing in each cycle
 * @param partPatterns - the code of each part, in cable order
 * @returns the call, or `silence` when no cycle plays a part that exists
 */
export const writeStrudelFlowArrange = (sequence: number[][], partPatterns: string[]): string => {
  const sections = compressStrudelFlowArrange(sequence).map(
    ({ cycles, parts }) => `[${cycles}, ${writeSectionPattern(parts, partPatterns)}]`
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
