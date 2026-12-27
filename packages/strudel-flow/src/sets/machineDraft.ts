import type { MachineControl, MachineDefinition } from '../machines/types'
import type { MachineDraft, MachineDraftKnob } from './types'

const DEFAULT_KNOB_RANGE = { min: 0, max: 1, step: 0.01, defaultValue: 0.5 } as const
const MAX_KNOBS = 12

/**
 * A blank form for a new machine.
 * @returns a draft with no knobs
 */
export const createBlankMachineDraft = (): MachineDraft => ({
  editingId: null,
  name: '',
  finish: 'cream',
  knobs: []
})

/**
 * Fills the form from a machine the user made, to edit it.
 * @param machine - a user machine with plain knobs
 * @returns a draft that saves back over the same machine
 */
export const draftFromMachine = (machine: MachineDefinition): MachineDraft => ({
  editingId: machine.id,
  name: machine.name,
  finish: machine.finish,
  knobs: machine.sections
    .flatMap((section) => section.controls)
    .map(({ functionName, label, min, max, step, defaultValue, curve }) => ({
      functionName,
      label,
      min,
      max,
      step,
      defaultValue,
      curve
    }))
})

const labelFromFunctionName = (functionName: string): string =>
  `${functionName.charAt(0).toUpperCase()}${functionName.slice(1)}`

/**
 * Adds a knob for a function, once: a function already on the machine is left alone.
 * @param draft - the form state
 * @param functionName - the Strudel function the knob writes
 * @param range - the range to start from, such as the one the function's documentation gives
 * @returns the draft with the knob at the end, or the same draft when it is full or has it
 */
export const addDraftKnob = (
  draft: MachineDraft,
  functionName: string,
  range: Partial<Pick<MachineDraftKnob, 'min' | 'max' | 'step' | 'defaultValue'>> = {}
): MachineDraft =>
  draft.knobs.length >= MAX_KNOBS || draft.knobs.some((knob) => knob.functionName === functionName)
    ? draft
    : {
        ...draft,
        knobs: [
          ...draft.knobs,
          {
            functionName,
            label: labelFromFunctionName(functionName),
            curve: 'linear',
            ...DEFAULT_KNOB_RANGE,
            ...range
          }
        ]
      }

/**
 * Removes the knob at a position.
 * @param draft - the form state
 * @param knobIndex - the position of the knob
 * @returns the draft without it
 */
export const removeDraftKnob = (draft: MachineDraft, knobIndex: number): MachineDraft => ({
  ...draft,
  knobs: draft.knobs.filter((_knob, index) => index !== knobIndex)
})

/**
 * Changes some fields of one knob.
 * @param draft - the form state
 * @param knobIndex - the position of the knob
 * @param changes - the fields to change
 * @returns the draft with the knob updated
 */
export const updateDraftKnob = (
  draft: MachineDraft,
  knobIndex: number,
  changes: Partial<MachineDraftKnob>
): MachineDraft => ({
  ...draft,
  knobs: draft.knobs.map((knob, index) => (index === knobIndex ? { ...knob, ...changes } : knob))
})

/**
 * What stops a draft from being saved, in words for the form.
 * @param draft - the form state
 * @returns one message per problem; empty when the draft can be saved
 */
export const findDraftProblems = (draft: MachineDraft): string[] => [
  ...(draft.name.trim().length === 0 ? ['Give the machine a name.'] : []),
  ...(draft.knobs.length === 0 ? ['Add at least one function.'] : []),
  ...draft.knobs.flatMap((knob) => [
    ...(knob.min < knob.max
      ? []
      : [`${knob.functionName}: the minimum must be below the maximum.`]),
    ...(knob.defaultValue >= knob.min && knob.defaultValue <= knob.max
      ? []
      : [`${knob.functionName}: the default must sit inside the range.`]),
    ...(knob.curve === 'log' && knob.min <= 0
      ? [`${knob.functionName}: a log curve needs a minimum above zero.`]
      : [])
  ])
]

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^\da-z]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * A machine id that no other machine has.
 * @param name - the machine's name
 * @param takenIds - the ids already in use
 * @returns an id starting with user- and the name, with a number added when it is taken
 */
export const createUserMachineId = (name: string, takenIds: readonly string[]): string => {
  const base = `user-${slugify(name) || 'machine'}`
  const pick = (suffix: number): string => {
    const candidate = suffix === 1 ? base : `${base}-${suffix}`
    return takenIds.includes(candidate) ? pick(suffix + 1) : candidate
  }
  return pick(1)
}

const toControl = (knob: MachineDraftKnob, index: number): MachineControl => ({
  id: `${knob.functionName}-${index + 1}`,
  label: knob.label.trim() || labelFromFunctionName(knob.functionName),
  functionName: knob.functionName,
  min: knob.min,
  max: knob.max,
  step: knob.step,
  defaultValue: knob.defaultValue,
  curve: knob.curve
})

/**
 * Turns the form into a machine, an effect that chains one call per knob.
 * @param draft - the form state, with no problems
 * @param machineId - the id the machine gets
 * @returns the machine definition, to be validated before it is kept
 */
export const draftToMachine = (draft: MachineDraft, machineId: string): MachineDefinition => ({
  id: machineId,
  name: draft.name.trim(),
  description: `Your machine: ${draft.knobs.map((knob) => knob.functionName).join(', ')}.`,
  category: 'effect',
  finish: draft.finish,
  sections: [{ title: draft.name.trim(), controls: draft.knobs.map(toControl) }]
})
