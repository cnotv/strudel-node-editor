import type { Call } from './codeScanner'
import { isStringLiteral, readCall, readStringLiteral, splitTopLevel } from './codeScanner'
import { readStrudelFlowDrumSound, readStrudelFlowDrumSteps } from './drumPattern'
import { STRUDEL_FLOW_MAX_DRUM_ROWS, STRUDEL_FLOW_STEP_COUNT } from './config'
import { createStrudelFlowDrumRow } from './nodeDefaults'
import type { StrudelFlowBeatsData, StrudelFlowDrumRow } from './types'

const DEFAULT_KIT_BANK = ''

const SAMPLE_CALLS = new Set(['s', 'sound'])

type KitRow = { row: StrudelFlowDrumRow; bank: string }

const firstBarHits = (pattern: string): number[] =>
  (readStrudelFlowDrumSteps(pattern)?.[0] ?? []).flatMap((word, step) =>
    word === null ? [] : [step]
  )

type ReadCalls = { text: string; call: Call | null }[]

const isSampleLine = (head: Call | null): head is Call =>
  head !== null && SAMPLE_CALLS.has(head.name) && isStringLiteral(head.argument)

const findCall = (calls: ReadCalls, name: string): Call | undefined =>
  calls.find(({ call }) => call?.name === name)?.call ?? undefined

// Every call after the level, kept as written.
const writeExtras = (calls: ReadCalls): string =>
  calls
    .filter(({ call }) => call?.name !== 'bank' && call?.name !== 'gain')
    .map(({ text }) => `.${text}`)
    .join('')

const hasReadableCalls = (calls: ReadCalls, bank: Call | undefined): boolean =>
  calls.every(({ call }) => call !== null) && (bank === undefined || isStringLiteral(bank.argument))

const isBareLine = (bank: Call | undefined, level: Call | undefined, extras: string): boolean =>
  bank === undefined && level === undefined && extras.length === 0

// A drum is a sample line, then optionally a bank, a level and other calls:
// `s("bd*4").bank("RolandTR909").gain(.95).room(.25)`. A song that names no bank plays the default
// kit, which the empty bank stands for. A bare line is a step the Beats node already draws, so a
// kit is only for drums with more to say.
const readKitRow = (part: string): KitRow | null => {
  const [headText = '', ...callTexts] = splitTopLevel(part.trim(), '.')
  const head = readCall(headText)
  const calls = callTexts.map((text) => ({ text, call: readCall(text) }))
  const bank = findCall(calls, 'bank')
  const level = findCall(calls, 'gain')
  const extras = writeExtras(calls)
  if (!isSampleLine(head) || !hasReadableCalls(calls, bank) || isBareLine(bank, level, extras)) {
    return null
  }
  const pattern = readStringLiteral(head.argument)
  const sound = readStrudelFlowDrumSound(pattern)
  return sound === null
    ? null
    : {
        bank: bank === undefined ? DEFAULT_KIT_BANK : readStringLiteral(bank.argument),
        row: {
          ...createStrudelFlowDrumRow(sound, firstBarHits(pattern)),
          pattern,
          ...(level === undefined ? {} : { level: level.argument }),
          ...(extras.length > 0 ? { extras } : {})
        }
      }
}

/**
 * Gathers the drums among a song's arrange parts into one kit.
 * @param parts - the code of each part, in lane order
 * @param separateLanes - whether each drum is a lane of its own in an Arrange node
 * @returns the kit and the lane each of its drums had, or null when fewer than two drums share a bank (or all name none)
 */
export const readStrudelFlowDrumKit = (
  parts: string[],
  separateLanes: boolean
): { kit: StrudelFlowBeatsData; laneIndexes: number[] } | null => {
  const candidates = parts.map(readKitRow)
  const bank = candidates.find((candidate) => candidate !== null)?.bank
  const laneIndexes = candidates.flatMap((candidate, index) =>
    candidate?.bank === bank ? [index] : []
  )
  const rows = laneIndexes.flatMap((index) => candidates[index]?.row ?? [])
  return bank === undefined || rows.length < 2 || rows.length > STRUDEL_FLOW_MAX_DRUM_ROWS
    ? null
    : {
        laneIndexes,
        kit: {
          kind: 'beats',
          steps: STRUDEL_FLOW_STEP_COUNT,
          rows,
          showModifiers: false,
          bank,
          ...(separateLanes ? { separateLanes } : {})
        }
      }
}
