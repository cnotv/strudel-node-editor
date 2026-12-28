// Reads the mini-notation a drum is written in as steps, so a drum row can show its hits as
// buttons: a rest, a word, `[a b]` groups, `<a b>` alternation per bar, and `*` and `!` repeats.
// Anything else, such as `,` or `?`, is not something steps can show and reads as null.

type PatternNode =
  | { kind: 'rest' }
  | { kind: 'word'; text: string }
  | { kind: 'sequence'; items: PatternNode[] }
  | { kind: 'alternation'; items: PatternNode[] }
  | { kind: 'fast'; node: PatternNode; times: number }

type PatternEvent = { start: number; word: string }

/** What plays on each of the sixteen steps of each bar; null is a rest. */
export type DrumStepBars = (string | null)[][]

const STEPS_PER_BAR = 16
const MAX_BARS = 16
const MAX_REPEAT = 64
const WORD_CHARACTER = /[^\s!()*,/:<>?@[\]~]/
const QUANTIZE_TOLERANCE = 1e-9

const UNREADABLE = 'pattern steps cannot show'

type Cursor = { text: string; index: number }

const peek = (cursor: Cursor): string => cursor.text.charAt(cursor.index)

const skipSpace = (cursor: Cursor): Cursor => {
  const skipped = /^\s*/.exec(cursor.text.slice(cursor.index))?.[0].length ?? 0
  return { ...cursor, index: cursor.index + skipped }
}

const fail = (): never => {
  throw new Error(UNREADABLE)
}

const readWord = (cursor: Cursor): { node: PatternNode; cursor: Cursor } => {
  const end =
    cursor.index + (/^[^\s!()*,/:<>?@[\]~]+/.exec(cursor.text.slice(cursor.index))?.[0].length ?? 0)
  return end === cursor.index
    ? fail()
    : {
        node: { kind: 'word', text: cursor.text.slice(cursor.index, end) },
        cursor: { ...cursor, index: end }
      }
}

const readCount = (cursor: Cursor): { count: number | null; cursor: Cursor } => {
  const digits = /^\d+/.exec(cursor.text.slice(cursor.index))?.[0] ?? ''
  return {
    count: digits.length === 0 ? null : Number(digits),
    cursor: { ...cursor, index: cursor.index + digits.length }
  }
}

const readAtom = (cursor: Cursor): { node: PatternNode; cursor: Cursor } => {
  const character = peek(cursor)
  if (character === '~') {
    return { node: { kind: 'rest' }, cursor: { ...cursor, index: cursor.index + 1 } }
  }
  if (character === '[' || character === '<') {
    const closing = character === '[' ? ']' : '>'
    const inner = readItems({ ...cursor, index: cursor.index + 1 }, closing)
    return {
      node: { kind: character === '[' ? 'sequence' : 'alternation', items: inner.items },
      cursor: inner.cursor
    }
  }
  return WORD_CHARACTER.test(character) ? readWord(cursor) : fail()
}

// `a*4` plays a four times in its slot; `a!3` is three slots of a, and a bare `a!` is two.
const readSuffixes = (
  node: PatternNode,
  cursor: Cursor
): { nodes: PatternNode[]; cursor: Cursor } => {
  const character = peek(cursor)
  if (character === '*') {
    const { count, cursor: after } = readCount({ ...cursor, index: cursor.index + 1 })
    return count === null || count < 1 || count > MAX_REPEAT
      ? fail()
      : readSuffixes({ kind: 'fast', node, times: count }, after)
  }
  if (character === '!') {
    const { count, cursor: after } = readCount({ ...cursor, index: cursor.index + 1 })
    const total = count ?? 2
    return total < 1 || total > MAX_REPEAT
      ? fail()
      : { nodes: Array.from({ length: total }, () => node), cursor: after }
  }
  return { nodes: [node], cursor }
}

const readItems = (
  cursor: Cursor,
  closing: string | null
): { items: PatternNode[]; cursor: Cursor } => {
  const at = skipSpace(cursor)
  if (at.index >= at.text.length) {
    return closing === null ? { items: [], cursor: at } : fail()
  }
  if (peek(at) === closing) {
    return { items: [], cursor: { ...at, index: at.index + 1 } }
  }
  const atom = readAtom(at)
  const suffixed = readSuffixes(atom.node, atom.cursor)
  const rest = readItems(suffixed.cursor, closing)
  return { items: [...suffixed.nodes, ...rest.items], cursor: rest.cursor }
}

const alternationLengths = (node: PatternNode): number[] => {
  switch (node.kind) {
    case 'alternation':
      return [node.items.length, ...node.items.flatMap(alternationLengths)]
    case 'sequence':
      return node.items.flatMap(alternationLengths)
    case 'fast':
      return alternationLengths(node.node)
    default:
      return []
  }
}

const greatestCommonDivisor = (first: number, second: number): number =>
  second === 0 ? first : greatestCommonDivisor(second, first % second)

const leastCommonMultiple = (first: number, second: number): number =>
  (first * second) / greatestCommonDivisor(first, second)

const eventsOf = (node: PatternNode, cycle: number): PatternEvent[] => {
  switch (node.kind) {
    case 'rest':
      return []
    case 'word':
      return [{ start: 0, word: node.text }]
    case 'sequence':
      return node.items.flatMap((item, index) =>
        eventsOf(item, cycle).map((event) => ({
          ...event,
          start: (index + event.start) / node.items.length
        }))
      )
    case 'alternation': {
      const chosen = node.items[cycle % node.items.length]
      return chosen === undefined ? [] : eventsOf(chosen, cycle)
    }
    default:
      return Array.from({ length: node.times }, (_, repeat) =>
        eventsOf(node.node, cycle * node.times + repeat).map((event) => ({
          ...event,
          start: (repeat + event.start) / node.times
        }))
      ).flat()
  }
}

const toStepBar = (events: PatternEvent[]): (string | null)[] => {
  const bar: (string | null)[] = Array.from({ length: STEPS_PER_BAR }, () => null)
  return events.reduce((filled, event) => {
    const position = event.start * STEPS_PER_BAR
    const step = Math.round(position)
    if (Math.abs(position - step) > QUANTIZE_TOLERANCE || step >= STEPS_PER_BAR) {
      return fail()
    }
    return filled[step] === null
      ? filled.map((current, index) => (index === step ? event.word : current))
      : fail()
  }, bar)
}

/**
 * Reads a mini-notation line as the hits of each bar it takes to repeat. A line with
 * `<a b>` alternation spans several bars; a plain line is one.
 * @param pattern - the text between the quotes, such as `~ cp ~ [cp ~ ~ <~ cp>]`
 * @returns the word on each of sixteen steps per bar, or null when steps cannot show it
 */
export const readStrudelFlowDrumSteps = (pattern: string): DrumStepBars | null => {
  try {
    const { items } = readItems({ text: pattern, index: 0 }, null)
    const root: PatternNode = { kind: 'sequence', items }
    const barCount = alternationLengths(root).reduce(leastCommonMultiple, 1)
    return barCount > MAX_BARS
      ? null
      : Array.from({ length: barCount }, (_, bar) => toStepBar(eventsOf(root, bar)))
  } catch (error) {
    if (error instanceof Error && error.message === UNREADABLE) {
      return null
    }
    throw error
  }
}

/**
 * Writes the hits of each bar back as one line: sixteen steps for a bar, or an alternation of
 * bars when the pattern spans several.
 * @param bars - the word on each step of each bar, null for a rest
 * @returns the mini-notation to put between the quotes
 */
export const writeStrudelFlowDrumSteps = (bars: DrumStepBars): string => {
  const lines = bars.map((bar) => bar.map((word) => word ?? '~').join(' '))
  return lines.length === 1 ? (lines[0] ?? '') : `<${lines.map((line) => `[${line}]`).join(' ')}>`
}

/**
 * The sound a drum line plays: its one word that is not a rest.
 * @param pattern - the text between the quotes
 * @returns the word, or null when the line plays no sound or several
 */
export const readStrudelFlowDrumSound = (pattern: string): string | null => {
  const words = [
    ...new Set(pattern.match(/[^\s!()*,/:<>?@[\]~]+/g)?.filter((word) => !/^\d+$/.test(word)))
  ]
  return words.length === 1 ? (words[0] ?? null) : null
}
