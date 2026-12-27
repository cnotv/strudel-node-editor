import { isStringLiteral, readCall, readStringLiteral, splitTopLevel } from '../codeScanner'
import type { Call } from '../codeScanner'
import { listMachines } from './findMachine'
import { createStrudelFlowMachineData } from './machineNodeData'
import { machineStepKey } from './machineSteps'
import type { StrudelFlowMachineData } from '../types'
import type { MachineControl, MachineDefinition, MachineSequencerRow, MachineValues } from './types'

type Claim = { id: string; value: number }

type PrefixMatch = { values: MachineValues; consumed: number; isWhole: boolean }

/** A run of calls read as one machine. */
export type MachineCodeMatch = { data: StrudelFlowMachineData; consumed: number }

const REST_STEP = '~'
const UNKNOWN_STEP = -1

const readNumberArgument = (argument: string): number | null => {
  const value = Number(argument.trim())
  return argument.trim().length > 0 && Number.isFinite(value) ? value : null
}

const machineControls = (machine: MachineDefinition): MachineControl[] =>
  machine.sections.flatMap((section) => section.controls)

// Controls are read in faceplate order, so calls written in another order stay separate nodes and
// the code keeps the order it was written in.
const claimControl = (
  machine: MachineDefinition,
  call: Call,
  claimedIds: string[]
): Claim | null => {
  const controls = machineControls(machine)
  const lastClaimedIndex = Math.max(
    -1,
    ...claimedIds.map((id) => controls.findIndex((c) => c.id === id))
  )
  const control = controls.find(
    (candidate, index) => candidate.functionName === call.name && index > lastClaimedIndex
  )
  if (control === undefined) {
    return null
  }
  if (control.options !== undefined) {
    const optionIndex = isStringLiteral(call.argument)
      ? control.options.indexOf(readStringLiteral(call.argument))
      : -1
    return optionIndex === -1 ? null : { id: control.id, value: optionIndex }
  }
  const value = readNumberArgument(call.argument)
  return value === null ? null : { id: control.id, value }
}

const claimSwitch = (
  machine: MachineDefinition,
  call: Call,
  claimedIds: string[]
): Claim | null => {
  const machineSwitch = (machine.switches ?? []).find(
    (candidate) =>
      candidate.functionName === call.name &&
      !claimedIds.includes(candidate.id) &&
      readNumberArgument(call.argument) === candidate.onValue
  )
  return machineSwitch === undefined ? null : { id: machineSwitch.id, value: 1 }
}

// A machine reads calls from the front of the run for as long as each one is a control or switch
// of its own that it has not read yet, so `.lpf(800).lpq(4)` is one Filter and a repeat starts anew.
const matchPrefix = (machine: MachineDefinition, calls: Call[]): PrefixMatch => {
  const claims = calls.reduce<{ list: Claim[]; done: boolean }>(
    (state, call) => {
      if (state.done) {
        return state
      }
      const claimedIds = state.list.map((claim) => claim.id)
      const claim =
        claimControl(machine, call, claimedIds) ?? claimSwitch(machine, call, claimedIds)
      return claim === null
        ? { ...state, done: true }
        : { list: [...state.list, claim], done: false }
    },
    { list: [], done: false }
  ).list
  const controlIds = machineControls(machine).map((control) => control.id)
  return {
    values: Object.fromEntries(claims.map((claim) => [claim.id, claim.value])),
    consumed: claims.length,
    isWhole: controlIds.every((id) => claims.some((claim) => claim.id === id))
  }
}

const withClaimedValues = (machineId: string, claimed: MachineValues): StrudelFlowMachineData => {
  const fresh = createStrudelFlowMachineData(machineId)
  return { ...fresh, values: { ...fresh.values, ...claimed } }
}

const SWEEP_ARGUMENT_PATTERN =
  /^(\w+)\.range\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)\.slow\(\s*([\d.]+)\s*\)$/

const optionIndexOf = (machine: MachineDefinition, controlId: string, option: string): number =>
  machineControls(machine)
    .find((control) => control.id === controlId)
    ?.options?.indexOf(option) ?? -1

const readSweepValues = (
  sweep: MachineDefinition,
  call: Call,
  parts: RegExpExecArray
): MachineValues | null => {
  const [, shape = '', low = '', high = '', bars = ''] = parts
  const targetIndex = optionIndexOf(sweep, 'target', call.name)
  const shapeIndex = optionIndexOf(sweep, 'shape', shape)
  return targetIndex === -1 || shapeIndex === -1
    ? null
    : {
        target: targetIndex,
        shape: shapeIndex,
        low: Number(low),
        high: Number(high),
        bars: Number(bars)
      }
}

// A sweep is one call whose argument is a signal, so it is read whole rather than claimed knob by knob.
const readSweepMatch = (call: Call | undefined): MachineCodeMatch | null => {
  const sweep = listMachines().find((machine) => machine.sweep === true)
  const parts = call === undefined ? null : SWEEP_ARGUMENT_PATTERN.exec(call.argument.trim())
  if (sweep === undefined || call === undefined || parts === null) {
    return null
  }
  const values = readSweepValues(sweep, call, parts)
  return values === null ? null : { data: withClaimedValues(sweep.id, values), consumed: 1 }
}

/**
 * Reads the front of a run of calls as the one effect machine that explains the most of them, so
 * a longer fit such as Overdrive's drive, tone and level beats the Filter's single lpf. When two
 * machines explain the same number, the one listed first wins.
 * @param calls - the chained calls that follow, in order
 * @returns the machine node and how many calls it read, or null when no machine owns the first call
 */
export const matchEffectMachine = (calls: Call[]): MachineCodeMatch | null => {
  return readSweepMatch(calls[0]) ?? matchClaimingMachine(calls)
}

const matchClaimingMachine = (calls: Call[]): MachineCodeMatch | null => {
  const best = listMachines()
    .filter((machine) => machine.sequencer === undefined && machine.sweep !== true)
    .reduce<{
      machineId: string
      match: PrefixMatch
    } | null>((leader, machine) => {
      const match = matchPrefix(machine, calls)
      const isAllowed = machine.matchWholeRun !== true || match.isWhole
      return isAllowed && match.consumed > (leader?.match.consumed ?? 0)
        ? { machineId: machine.id, match }
        : leader
    }, null)
  return best === null
    ? null
    : {
        data: withClaimedValues(best.machineId, best.match.values),
        consumed: best.match.consumed
      }
}

const readStepToken = (row: MachineSequencerRow, token: string): number => {
  if (token === REST_STEP) {
    return 0
  }
  const tokenIndex = row.tokens.indexOf(token)
  return tokenIndex === -1 ? UNKNOWN_STEP : tokenIndex + 1
}

const readRowSteps = (
  row: MachineSequencerRow,
  stepCount: number,
  expression: string
): number[] | null => {
  const call = readCall(expression)
  if (call === null || call.name !== row.functionName || !isStringLiteral(call.argument)) {
    return null
  }
  const steps = readStringLiteral(call.argument)
    .split(/\s+/)
    .map((token) => readStepToken(row, token))
  return steps.length === stepCount && !steps.includes(UNKNOWN_STEP) ? steps : null
}

const readStackRows = (machine: MachineDefinition, head: Call): number[][] | null => {
  const { sequencer } = machine
  if (sequencer === undefined || sequencer.rows.length < 2 || head.name !== 'stack') {
    return null
  }
  const elements = splitTopLevel(head.argument, ',')
  const stepsByRow = sequencer.rows.map((row, index) =>
    readRowSteps(row, sequencer.stepCount, elements[index] ?? '')
  )
  return elements.length === sequencer.rows.length && stepsByRow.every((steps) => steps !== null)
    ? stepsByRow.filter((steps): steps is number[] => steps !== null)
    : null
}

const isSoundCall = (call: Call | undefined, sound: string): boolean =>
  call?.name === 's' && isStringLiteral(call.argument) && readStringLiteral(call.argument) === sound

const readSingleRow = (
  machine: MachineDefinition,
  head: Call,
  calls: Call[]
): { stepsByRow: number[][]; calls: Call[] } | null => {
  const { sequencer } = machine
  const [row] = sequencer?.rows ?? []
  if (sequencer === undefined || row === undefined || sequencer.rows.length !== 1) {
    return null
  }
  const steps = readRowSteps(row, sequencer.stepCount, `${head.name}(${head.argument})`)
  const [soundCall, ...afterSound] = calls
  const hasSound = row.sound === undefined || isSoundCall(soundCall, row.sound)
  return steps === null || !hasSound
    ? null
    : { stepsByRow: [steps], calls: row.sound === undefined ? calls : afterSound }
}

const stepValues = (machine: MachineDefinition, stepsByRow: number[][]): MachineValues =>
  Object.fromEntries(
    (machine.sequencer?.rows ?? []).flatMap((row, rowIndex) =>
      (stepsByRow[rowIndex] ?? []).map((state, stepIndex) => [
        machineStepKey(row.id, stepIndex),
        state
      ])
    )
  )

const isAcceptedRead = (
  machine: MachineDefinition,
  match: PrefixMatch,
  isStack: boolean
): boolean => {
  const [row] = machine.sequencer?.rows ?? []
  const isAllowed = machine.matchWholeRun !== true || match.isWhole
  const isDistinctive = isStack || row?.sound !== undefined || match.consumed > 0
  return isAllowed && isDistinctive
}

const readInstrumentMachine = (
  machine: MachineDefinition,
  head: Call,
  calls: Call[]
): { data: StrudelFlowMachineData; remaining: Call[] } | null => {
  const stack = readStackRows(machine, head)
  const single = stack === null ? readSingleRow(machine, head, calls) : null
  const stepsByRow = stack ?? single?.stepsByRow
  if (stepsByRow === undefined) {
    return null
  }
  const afterHead = single?.calls ?? calls
  const match = matchPrefix(machine, afterHead)
  return isAcceptedRead(machine, match, stack !== null)
    ? {
        data: withClaimedValues(machine.id, {
          ...stepValues(machine, stepsByRow),
          ...match.values
        }),
        remaining: afterHead.slice(match.consumed)
      }
    : null
}

/**
 * Reads a pattern head and the calls after it as an instrument machine that plays its own steps,
 * such as the Drum machine or the Acid bass.
 * @param head - the head call, such as `stack(...)` or `note("c2 ~ c3")`
 * @param calls - the calls chained after the head
 * @returns the machine node and the calls it did not read, or null when no machine fits
 */
export const readInstrumentMachineHead = (
  head: Call,
  calls: Call[]
): { data: StrudelFlowMachineData; remaining: Call[] } | null =>
  listMachines()
    .filter((machine) => machine.sequencer !== undefined)
    .reduce<{
      data: StrudelFlowMachineData
      remaining: Call[]
    } | null>((found, machine) => found ?? readInstrumentMachine(machine, head, calls), null)
