import { isStringLiteral, readStringLiteral, splitMiniNotation, splitTopLevel } from './codeScanner'
import type { StrudelFlowArrangeElement } from './types'

const DECLARATION_PATTERN = /^(?:const|let|var)\s+([$A-Z_a-z][\w$]*)\s*=\s*([\S\s]+?);?\s*$/
const IDENTIFIER_PATTERN = /^[$A-Z_a-z][\w$]*$/
const ARRANGE_PATTERN = /^arrange\s*\(([\S\s]*)\)$/
const ROOT_NOTES_PATTERN = /^([\S\s]+?)\s*\.rootNotes\(\s*(\d+)\s*\)$/
// The root of a chord symbol such as `Bb^7` or `F#m`, which is what rootNotes keeps.
const CHORD_SYMBOL_PATTERN = /(?<![\w#])([A-G][#b]?)[\w#+^-]*/g
const CALL_PATTERN = /^([$A-Z_a-z][\w$]*)\s*\(([\S\s]*)\)$/
// `(changes, end) => arrange(...)`: only an arrow function with a plain list of names.
const ARROW_PATTERN = /^\(([^()]*)\)\s*=>\s*([\S\s]+)$/
// A string literal is matched first so a word inside one is never taken for a name.
const NAME_OR_STRING_PATTERN =
  /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|(?<![\w$.])([$A-Z_a-z][\w$]*)(?![\w$])/g
const SECTION_PATTERN = /^\[([\S\s]*)]$/
const REPEAT_PATTERN = /^([\S\s]+)!(\d+)$/
// A head called on its own, never as a method: `.chord(x)` voices a pattern rather than being one.
const VARIABLE_HEAD_PATTERN = /(?<![\w$.])(note|chord)\(\s*([$A-Z_a-z][\w$]*)\s*\)/g
const SILENCE = 'silence'
const REST = '~'
const MAX_DEPTH = 8
// An arrangement whose sections only line up again after more passes than this stays as code.
const MAX_PASSES = 8

const isWhitespace = (character: string): boolean => /\s/.test(character)

const greatestCommonDivisor = (first: number, second: number): number =>
  second === 0 ? first : greatestCommonDivisor(second, first % second)

const leastCommonMultiple = (first: number, second: number): number =>
  (first * second) / greatestCommonDivisor(first, second)

// A step whose timing reaches past its own cycle, or that alternates on its own, would play
// differently once moved into another slot of a longer alternation.
const isSelfContainedBar = (bar: string): boolean =>
  !bar.includes('<') &&
  !bar.includes('/') &&
  bar !== '_' &&
  splitMiniNotation(bar, (character) => character === '@').length <= 1

const asBar = (pattern: string): string =>
  splitMiniNotation(pattern, isWhitespace).length > 1 ||
  splitMiniNotation(pattern, (character) => character === ',').length > 1
    ? `[${pattern}]`
    : pattern

const expandRepeat = (item: string): string[] => {
  const repeat = REPEAT_PATTERN.exec(item)
  return repeat === null ? [item] : Array.from({ length: Number(repeat[2]) }, () => repeat[1])
}

const isAlternation = (pattern: string): boolean =>
  pattern.startsWith('<') &&
  pattern.endsWith('>') &&
  splitMiniNotation(pattern, isWhitespace).length === 1 &&
  splitMiniNotation(pattern, (character) => character === ',').length === 1

// One cycle per entry, for as many cycles as the pattern takes to repeat.
const readBars = (pattern: string): string[] | null => {
  const bars = isAlternation(pattern)
    ? splitMiniNotation(pattern.slice(1, -1), isWhitespace).flatMap(expandRepeat)
    : [asBar(pattern)]
  return bars.length > 0 && bars.every(isSelfContainedBar) ? bars : null
}

const writeBars = (bars: string[]): string =>
  `<${bars
    .reduce<{ bar: string; count: number }[]>((runs, bar) => {
      const last = runs.at(-1)
      return last?.bar === bar
        ? [...runs.slice(0, -1), { bar, count: last.count + 1 }]
        : [...runs, { bar, count: 1 }]
    }, [])
    .map(({ bar, count }) => (count > 1 ? `${bar}!${count}` : bar))
    .join(' ')}>`

type Section = { cycles: number; bars: string[] }

const readSection = (
  text: string,
  variables: Map<string, string>,
  depth: number
): Section | null => {
  const inner = SECTION_PATTERN.exec(text.trim())?.[1]
  const [cyclesText, value, ...rest] = inner === undefined ? [] : splitTopLevel(inner, ',')
  const cycles = Number(cyclesText)
  if (value === undefined || rest.length > 0 || !Number.isInteger(cycles) || cycles < 1) {
    return null
  }
  const pattern = resolveMiniNotation(value, variables, depth + 1)
  const bars = pattern === null ? null : readBars(pattern)
  return bars === null ? null : { cycles, bars }
}

// `arrange` plays each section for its cycles, and a section picks up on the next pass where it
// stopped, so the unrolled bars run until every section is back at its own start.
const resolveArrange = (
  argument: string,
  variables: Map<string, string>,
  depth: number
): string | null => {
  const sections = splitTopLevel(argument, ',').map((text) => readSection(text, variables, depth))
  if (sections.length === 0 || sections.some((section) => section === null)) {
    return null
  }
  const readSections = sections.filter((section): section is Section => section !== null)
  const passes = readSections.reduce(
    (result, { cycles, bars }) =>
      leastCommonMultiple(result, bars.length / greatestCommonDivisor(cycles, bars.length)),
    1
  )
  if (passes > MAX_PASSES) {
    return null
  }
  return writeBars(
    Array.from({ length: passes }, (_, pass) => pass).flatMap((pass) =>
      readSections.flatMap(({ cycles, bars }) =>
        Array.from(
          { length: cycles },
          (_, cycle) => bars[(pass * cycles + cycle) % bars.length] ?? REST
        )
      )
    )
  )
}

// Strudel's `rootNotes(octave)`: each chord of a progression becomes its root note.
const toRootNotes = (chords: string, octave: string): string | null => {
  const roots = chords.replace(
    CHORD_SYMBOL_PATTERN,
    (_symbol, root: string) => `${root.toLowerCase()}${octave}`
  )
  return roots === chords ? null : roots
}

const substituteParameters = (body: string, values: Map<string, string>): string =>
  body.replace(NAME_OR_STRING_PATTERN, (match, name: string | undefined) =>
    name === undefined ? match : (values.get(name) ?? match)
  )

// A call to an arrow function the song declared reads as the function's body with each
// argument written in place of its parameter.
const expandDeclaredCall = (trimmed: string, variables: Map<string, string>): string | null => {
  const call = CALL_PATTERN.exec(trimmed)
  const declared = call === null ? undefined : variables.get(call[1])
  const arrow = declared === undefined ? null : ARROW_PATTERN.exec(declared)
  if (call === null || arrow === null) {
    return null
  }
  const parameters = splitTopLevel(arrow[1], ',')
  const values = splitTopLevel(call[2], ',')
  return parameters.length === values.length &&
    parameters.every((name) => IDENTIFIER_PATTERN.test(name))
    ? substituteParameters(
        arrow[2],
        new Map(parameters.map((name, index) => [name, values[index]]))
      )
    : null
}

// A value written as code rather than as a string: root notes of chords, an arrangement, or a
// call to an arrow function the song declared.
const resolveCodePattern = (
  trimmed: string,
  variables: Map<string, string>,
  depth: number
): string | null => {
  const rootNotes = ROOT_NOTES_PATTERN.exec(trimmed)
  if (rootNotes !== null) {
    const chords = resolveMiniNotation(rootNotes[1], variables, depth + 1)
    return chords === null ? null : toRootNotes(chords, rootNotes[2])
  }
  const arrangement = ARRANGE_PATTERN.exec(trimmed)?.[1]
  if (arrangement !== undefined) {
    return resolveArrange(arrangement, variables, depth)
  }
  const expanded = expandDeclaredCall(trimmed, variables)
  return expanded === null ? null : resolveMiniNotation(expanded, variables, depth + 1)
}

const resolveMiniNotation = (
  value: string,
  variables: Map<string, string>,
  depth: number
): string | null => {
  const trimmed = value.trim()
  if (depth > MAX_DEPTH) {
    return null
  }
  if (trimmed === SILENCE) {
    return REST
  }
  if (isStringLiteral(trimmed)) {
    return readStringLiteral(trimmed)
  }
  const declared = IDENTIFIER_PATTERN.test(trimmed) ? variables.get(trimmed) : undefined
  return declared === undefined
    ? resolveCodePattern(trimmed, variables, depth)
    : resolveMiniNotation(declared, variables, depth + 1)
}

/**
 * Reads the constants a program declares, by name, so a pattern that plays one can be read.
 * @param statements - the program's setup statements
 * @returns each declared name with the code of its value
 */
export const readStrudelFlowVariables = (statements: string[]): Map<string, string> =>
  new Map(
    statements.flatMap((statement): [string, string][] => {
      const declaration = DECLARATION_PATTERN.exec(statement.trim())
      return declaration === null ? [] : [[declaration[1], declaration[2].trim()]]
    })
  )

/**
 * Writes the mini notation a constant holds in place of its name in `note(name)` and
 * `chord(name)`, so the line reads as a Notes node. A string, `silence`, another constant or an
 * `arrange(...)` of those is inlined; anything else, such as a function of the song's own, stays
 * as written.
 * @param expression - one pattern expression
 * @param variables - the program's constants, from `readStrudelFlowVariables`
 * @returns the expression with every readable constant inlined
 */
export const inlineStrudelFlowPatternVariables = (
  expression: string,
  variables: Map<string, string>
): string =>
  expression.replace(VARIABLE_HEAD_PATTERN, (call, head: string, name: string) => {
    const pattern = resolveMiniNotation(name, variables, 0)
    return pattern === null ? call : `${head}(${JSON.stringify(pattern)})`
  })

const resolveDeclaredExpression = (
  name: string,
  variables: Map<string, string>,
  depth: number
): string => {
  const declared = depth > MAX_DEPTH ? undefined : variables.get(name)
  return declared === undefined
    ? name
    : IDENTIFIER_PATTERN.test(declared)
      ? resolveDeclaredExpression(declared, variables, depth + 1)
      : declared
}

const STACK_PATTERN = /^stack\s*\(([\S\s]*)\)$/

const chainText = (calls: string[]): string => calls.map((call) => `.${call}`).join('')

/**
 * Splits what one section of an `arrange` plays into its parts. A name stands for the code it was
 * declared with, a stack plays each element as a part of its own, and calls chained after a name
 * or a stack stay with that section instead of making a part of their own.
 * @param section - a section's pattern, such as `intro` or `stack(kick, pad.lpf(300))`
 * @param variables - the program's constants, from `readStrudelFlowVariables`
 * @returns each part's code, and the calls this section adds to it
 */
export const splitStrudelFlowArrangeSection = (
  section: string,
  variables: Map<string, string>
): StrudelFlowArrangeElement[] => {
  // The calls a section chains on are carried apart from a part's own code, so one part that
  // different sections shape differently stays one part.
  const split = (
    expression: string,
    sectionCalls: string,
    depth: number,
    outerName?: string
  ): StrudelFlowArrangeElement[] => {
    const [head = '', ...chained] = splitTopLevel(expression.trim(), '.')
    const calls = `${chainText(chained)}${sectionCalls}`
    const stacked = STACK_PATTERN.exec(head.trim())?.[1]
    if (stacked !== undefined && depth <= MAX_DEPTH) {
      return splitTopLevel(stacked, ',').flatMap((element) =>
        split(element.trim(), calls, depth + 1, outerName)
      )
    }
    const name = head.trim()
    if (!IDENTIFIER_PATTERN.test(name)) {
      return [{ pattern: expression.trim(), calls: sectionCalls, name: outerName }]
    }
    return splitName(name, calls, depth, outerName)
  }
  const splitName = (
    name: string,
    calls: string,
    depth: number,
    outerName?: string
  ): StrudelFlowArrangeElement[] => {
    const declared = resolveDeclaredExpression(name, variables, 0)
    if (!STACK_PATTERN.test(declared) || depth > MAX_DEPTH) {
      return [{ pattern: declared, calls, name: outerName ?? name }]
    }
    // The section's own name, such as intro, is not a part; a stack named inside one, such as piano, is.
    return split(declared, calls, depth + 1, outerName ?? (depth > 0 ? name : undefined))
  }
  return split(section, '', 0)
}
