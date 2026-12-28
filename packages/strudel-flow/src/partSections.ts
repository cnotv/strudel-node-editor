import { isStrudelFlowInstrument } from './nodeDefaults'
import { getStrudelFlowNodeDefinition } from './nodeDefinitions'
import { generateStrudelFlowNodePattern } from './nodePatterns'
import type { StrudelFlowNode, StrudelFlowPartSection } from './types'

const NOTE_SHAPING_KINDS = ['effect', 'voicing']
const RHYTHM_KINDS = ['struct', 'mask']

const titleOf = (member: StrudelFlowNode): string =>
  member.data.kind === 'function'
    ? member.data.name
    : getStrudelFlowNodeDefinition(member.data).title

const isNoteSource = (member: StrudelFlowNode): boolean =>
  isStrudelFlowInstrument(member.data) && member.data.kind !== 'machine'

const sectionOf = (members: StrudelFlowNode[]): StrudelFlowPartSection => {
  const [first] = members
  if (first === undefined) {
    return { kind: 'other', title: '', members }
  }
  if (isNoteSource(first)) {
    return { kind: 'notes', title: 'Notes', members }
  }
  if (RHYTHM_KINDS.includes(first.data.kind)) {
    return { kind: 'rhythm', title: 'Rhythm', members }
  }
  if (first.data.kind === 'voice') {
    return { kind: 'voice', title: 'Voice', members }
  }
  return {
    kind: first.data.kind === 'machine' ? 'machine' : 'other',
    title: titleOf(first),
    members
  }
}

const startsSection = (member: StrudelFlowNode, previous: StrudelFlowNode[]): boolean => {
  const [first] = previous
  return (
    first === undefined || !NOTE_SHAPING_KINDS.includes(member.data.kind) || !isNoteSource(first)
  )
}

/**
 * Groups a part's nodes, in cable order, into the sections of its panel: the source with the
 * effects that shape its notes, then the rhythm, the voice, and one section for each machine.
 * @param members - the part's nodes in cable order
 * @returns the sections in the same order
 */
export const groupStrudelFlowPartSections = (
  members: StrudelFlowNode[]
): StrudelFlowPartSection[] =>
  members
    .reduce<StrudelFlowNode[][]>((groups, member) => {
      const last = groups[groups.length - 1]
      return last !== undefined && !startsSection(member, last)
        ? [...groups.slice(0, -1), [...last, member]]
        : [...groups, [member]]
    }, [])
    .map(sectionOf)

/**
 * Writes the code a part makes: its nodes chained in order, the source first.
 * @param members - the part's nodes in cable order
 * @returns the part's pattern, or an empty string when it makes no sound
 */
export const generateStrudelFlowPartPattern = (members: StrudelFlowNode[]): string =>
  members.reduce(
    (pattern, member) =>
      generateStrudelFlowNodePattern(
        member.data,
        isStrudelFlowInstrument(member.data) ? '' : pattern
      ),
    ''
  )
