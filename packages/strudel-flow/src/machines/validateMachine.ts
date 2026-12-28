import type {
  MachineCategory,
  MachineCurve,
  MachineControl,
  MachineDefinition,
  MachineFinish,
  MachineSection,
  MachineValidationResult
} from './types'
import {
  displayProblems,
  optionProblems,
  switchListProblems,
  toDisplay,
  toSwitches
} from './validateMachineExtras'
import { sequencerProblems, toSequencer } from './validateSequencer'

const MACHINE_CATEGORIES: readonly MachineCategory[] = ['instrument', 'sound', 'effect', 'utility']
const MACHINE_FINISHES: readonly MachineFinish[] = ['cream', 'metal', 'teal']
const MACHINE_CURVES: readonly MachineCurve[] = ['linear', 'log']
const MAX_SECTIONS = 8
const MAX_CONTROLS_PER_SECTION = 12
const MAX_CONTROLS = 24
const MAX_TEXT_LENGTH = 60
const MAX_DESCRIPTION_LENGTH = 200

type Candidate = Record<string, unknown>

const isRecord = (value: unknown): value is Candidate =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isDescription = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_DESCRIPTION_LENGTH

const isShortText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT_LENGTH

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isCategory = (value: unknown): value is MachineCategory =>
  MACHINE_CATEGORIES.some((category) => category === value)

const isFinish = (value: unknown): value is MachineFinish =>
  MACHINE_FINISHES.some((finish) => finish === value)

const isCurve = (value: unknown): value is MachineCurve =>
  MACHINE_CURVES.some((curve) => curve === value)

type NumberField = 'min' | 'max' | 'step' | 'defaultValue'

const numberProblems = (label: string, candidate: Candidate): string[] =>
  (['min', 'max', 'step', 'defaultValue'] as const)
    .filter((field: NumberField) => !isFiniteNumber(candidate[field]))
    .map(
      (field) => `${label}: ${field === 'defaultValue' ? 'default' : field} must be a finite number`
    )

const defaultProblems = (
  label: string,
  min: number,
  max: number,
  defaultValue: number
): string[] =>
  defaultValue >= min && defaultValue <= max ? [] : [`${label}: default must sit inside the range`]

const logProblems = (label: string, min: number, curve: unknown): string[] =>
  curve === 'log' && min <= 0 ? [`${label}: a log curve needs a min above zero`] : []

const rangeProblems = (label: string, candidate: Candidate): string[] => {
  const { min, max, step, defaultValue, curve } = candidate
  if (
    !isFiniteNumber(min) ||
    !isFiniteNumber(max) ||
    !isFiniteNumber(step) ||
    !isFiniteNumber(defaultValue)
  ) {
    return []
  }
  return [
    ...(min < max ? [] : [`${label}: range needs min below max`]),
    ...(step > 0 ? [] : [`${label}: step must be above zero`]),
    ...defaultProblems(label, min, max, defaultValue),
    ...logProblems(label, min, curve)
  ]
}

const controlProblems = (
  candidate: unknown,
  knownFunctionNames: ReadonlySet<string>,
  position: string
): string[] => {
  if (!isRecord(candidate)) {
    return [`${position}: must be an object`]
  }
  const label = `control ${typeof candidate.id === 'string' ? candidate.id : position}`
  return [
    ...(isShortText(candidate.id) ? [] : [`${label}: id must be short text`]),
    ...(isShortText(candidate.label) ? [] : [`${label}: label must be short text`]),
    ...(typeof candidate.functionName === 'string' && knownFunctionNames.has(candidate.functionName)
      ? []
      : [`${label}: unknown Strudel function "${String(candidate.functionName)}"`]),
    ...(isCurve(candidate.curve) ? [] : [`${label}: curve must be linear or log`]),
    ...numberProblems(label, candidate),
    ...rangeProblems(label, candidate),
    ...optionProblems(label, candidate.options)
  ]
}

const sectionProblems = (
  candidate: unknown,
  knownFunctionNames: ReadonlySet<string>,
  position: string
): string[] => {
  if (!isRecord(candidate) || !Array.isArray(candidate.controls)) {
    return [`${position}: needs a title and a list of controls`]
  }
  const controls: unknown[] = candidate.controls
  return [
    ...(isShortText(candidate.title) ? [] : [`${position}: title must be short text`]),
    ...(controls.length > 0 && controls.length <= MAX_CONTROLS_PER_SECTION
      ? []
      : [`${position}: holds 1 to ${MAX_CONTROLS_PER_SECTION} controls`]),
    ...controls.flatMap((control, index) =>
      controlProblems(control, knownFunctionNames, `${position} control ${index + 1}`)
    )
  ]
}

const collectControlIds = (sections: unknown[]): string[] =>
  sections.flatMap((section) =>
    isRecord(section) && Array.isArray(section.controls)
      ? section.controls.flatMap((control: unknown) =>
          isRecord(control) && typeof control.id === 'string' ? [control.id] : []
        )
      : []
  )

const sharedProblems = (sections: unknown[]): string[] => {
  const controlIds = collectControlIds(sections)
  const duplicated = controlIds.filter((id, index) => controlIds.indexOf(id) !== index)
  return [
    ...(duplicated.length === 0
      ? []
      : [`control ids must be unique, repeated: ${duplicated.join(', ')}`]),
    ...(controlIds.length <= MAX_CONTROLS
      ? []
      : [`a machine holds at most ${MAX_CONTROLS} controls`])
  ]
}

const headerProblems = (candidate: Candidate): string[] => [
  ...(isShortText(candidate.id) ? [] : ['id must be short text']),
  ...(isShortText(candidate.name) ? [] : ['name must be short text']),
  ...(isDescription(candidate.description) ? [] : ['description must be a short sentence']),
  ...(isCategory(candidate.category)
    ? []
    : [`category must be one of ${MACHINE_CATEGORIES.join(', ')}`]),
  ...(isFinish(candidate.finish) ? [] : [`finish must be one of ${MACHINE_FINISHES.join(', ')}`])
]

const sectionListProblems = (
  sections: unknown[],
  knownFunctionNames: ReadonlySet<string>
): string[] => [
  ...(sections.length > 0 && sections.length <= MAX_SECTIONS
    ? []
    : [`a machine holds 1 to ${MAX_SECTIONS} sections`]),
  ...sections.flatMap((section, index) =>
    sectionProblems(section, knownFunctionNames, `section ${index + 1}`)
  ),
  ...sharedProblems(sections)
]

const toControl = (candidate: Candidate): MachineControl => ({
  id: String(candidate.id),
  label: String(candidate.label),
  functionName: String(candidate.functionName),
  min: Number(candidate.min),
  max: Number(candidate.max),
  step: Number(candidate.step),
  defaultValue: Number(candidate.defaultValue),
  curve: candidate.curve === 'log' ? 'log' : 'linear',
  ...(Array.isArray(candidate.options) ? { options: candidate.options.map(String) } : {}),
  ...(candidate.skipWhenDefault === true ? { skipWhenDefault: true } : {})
})

const toSection = (candidate: Candidate): MachineSection => ({
  title: String(candidate.title),
  controls: Array.isArray(candidate.controls)
    ? candidate.controls.filter(isRecord).map(toControl)
    : []
})

const toFlags = (candidate: Candidate): Pick<MachineDefinition, 'matchWholeRun' | 'sweep'> => ({
  ...(candidate.matchWholeRun === true ? { matchWholeRun: true } : {}),
  ...(candidate.sweep === true ? { sweep: true } : {})
})

/**
 * Checks a machine read from a set file or built in a form, before anything draws or compiles it.
 * Nothing is trusted: every field is checked and the result is rebuilt from the checked fields.
 * @param candidate - parsed JSON or a form's state
 * @param knownFunctionNames - the Strudel functions a control may be bound to
 * @returns the machine, or every problem found
 */
export const validateMachineDefinition = (
  candidate: unknown,
  knownFunctionNames: ReadonlySet<string>
): MachineValidationResult => {
  if (!isRecord(candidate) || !Array.isArray(candidate.sections)) {
    return { ok: false, errors: ['a machine needs an id, a name, a category and sections'] }
  }
  const sections: unknown[] = candidate.sections
  const errors = [
    ...headerProblems(candidate),
    ...sectionListProblems(sections, knownFunctionNames),
    ...sequencerProblems(candidate.sequencer, knownFunctionNames),
    ...switchListProblems(candidate.switches, knownFunctionNames, collectControlIds(sections)),
    ...displayProblems(candidate.display, collectControlIds(sections))
  ]
  if (errors.length > 0 || !isCategory(candidate.category) || !isFinish(candidate.finish)) {
    return { ok: false, errors }
  }
  const definition: MachineDefinition = {
    id: String(candidate.id),
    name: String(candidate.name),
    description: String(candidate.description),
    category: candidate.category,
    finish: candidate.finish,
    sections: sections.filter(isRecord).map(toSection),
    ...(candidate.sequencer === undefined ? {} : { sequencer: toSequencer(candidate.sequencer) }),
    ...(candidate.switches === undefined ? {} : { switches: toSwitches(candidate.switches) }),
    ...(candidate.display === undefined ? {} : { display: toDisplay(candidate.display) }),
    ...toFlags(candidate)
  }
  return { ok: true, definition }
}
