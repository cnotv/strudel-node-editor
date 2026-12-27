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
}

/** A machine's knob positions, by control id. */
export type MachineValues = Record<string, number>

export type MachineValidationResult =
  | { ok: true; definition: MachineDefinition }
  | { ok: false; errors: string[] }

export type MachineCurveReference = Pick<MachineControl, 'min' | 'max' | 'curve'>

export type MachineSnapReference = Pick<MachineControl, 'min' | 'max' | 'step'>
