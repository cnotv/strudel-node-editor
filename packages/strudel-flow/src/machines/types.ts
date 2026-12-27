export type MachineCategory = 'instrument' | 'effect' | 'utility'

/** The panel colour the faceplate is drawn in. */
export type MachineFinish = 'cream' | 'metal' | 'teal'

export type MachineCurve = 'linear' | 'log'

/** One knob on a machine's faceplate, bound to the Strudel function it writes. */
export type MachineControl = {
  id: string
  /** The word printed on the machine, such as Cutoff. */
  label: string
  functionName: string
  min: number
  max: number
  step: number
  defaultValue: number
  curve: MachineCurve
}

/**
 * One line of a step sequencer. A step holds 0 for silent, or the 1-based position of the token it
 * plays, so a drum row has one token and a bass row can have a low and a high note.
 */
export type MachineSequencerRow = {
  id: string
  label: string
  /** The Strudel function the row's steps are written into, such as s or note. */
  functionName: string
  /** What each non-zero step writes into the pattern, such as bd or c2. */
  tokens: string[]
  /** The sound a note row plays through, chained as .s(sound). */
  sound?: string
  defaultSteps: number[]
}

export type MachineSequencer = {
  stepCount: number
  rows: MachineSequencerRow[]
}

export type MachineSection = {
  title: string
  controls: MachineControl[]
}

export type MachineDefinition = {
  id: string
  name: string
  description: string
  category: MachineCategory
  finish: MachineFinish
  sections: MachineSection[]
  /** Present on a machine that plays its own pattern instead of reshaping one cabled in. */
  sequencer?: MachineSequencer
}

/** A machine's knob positions, by control id. */
export type MachineValues = Record<string, number>

export type MachineValidationResult =
  | { ok: true; definition: MachineDefinition }
  | { ok: false; errors: string[] }

export type MachineCurveReference = Pick<MachineControl, 'min' | 'max' | 'curve'>

export type MachineSnapReference = Pick<MachineControl, 'min' | 'max' | 'step'>
