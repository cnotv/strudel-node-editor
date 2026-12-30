import type { PaletteCommand } from './types'

const TITLE_STARTS_WITH_SCORE = 0
const TITLE_CONTAINS_SCORE = 1
const OTHER_FIELD_SCORE = 2

const toTokens = (query: string): string[] =>
  query
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token !== '')

const searchableText = (command: PaletteCommand): string =>
  [command.title, command.detail ?? '', command.group, ...(command.keywords ?? [])]
    .join(' ')
    .toLowerCase()

const scoreCommand = (command: PaletteCommand, tokens: string[]): number => {
  const title = command.title.toLowerCase()
  if (title.startsWith(tokens[0] ?? '')) {
    return TITLE_STARTS_WITH_SCORE
  }
  return tokens.every((token) => title.includes(token)) ? TITLE_CONTAINS_SCORE : OTHER_FIELD_SCORE
}

/**
 * Filters and ranks commands for what the user has typed. Every word must appear somewhere in
 * the command, and a title that starts with the first word comes before one that merely has it.
 * @param commands - every registered command, in registration order
 * @param query - what was typed; blank returns everything
 * @returns the matching commands, best first, keeping registration order within a rank
 */
export const searchPaletteCommands = (
  commands: PaletteCommand[],
  query: string
): PaletteCommand[] => {
  const tokens = toTokens(query)
  if (tokens.length === 0) {
    return commands
  }
  return commands
    .map((command, order) => ({ command, order }))
    .filter(({ command }) => tokens.every((token) => searchableText(command).includes(token)))
    .map((entry) => ({ ...entry, score: scoreCommand(entry.command, tokens) }))
    .sort((first, second) => first.score - second.score || first.order - second.order)
    .map(({ command }) => command)
}
