import { isStrudelFlowInstrumentKind } from './nodeDefaults'
import type { StrudelFlowEdge, StrudelFlowNode } from './types'

const isInstrument = (node: StrudelFlowNode): boolean => isStrudelFlowInstrumentKind(node.data.kind)

const isInstrumentMuted = (node: StrudelFlowNode): boolean =>
  'muted' in node.data && node.data.muted === true

const neighboursOf = (nodeId: string, edges: StrudelFlowEdge[]): string[] =>
  edges.flatMap((edge) => {
    if (edge.source === nodeId) {
      return [edge.target]
    }
    return edge.target === nodeId ? [edge.source] : []
  })

const connectedIds = (startId: string, edges: StrudelFlowEdge[], seen: string[] = []): string[] =>
  seen.includes(startId)
    ? seen
    : neighboursOf(startId, edges).reduce(
        (found, neighbourId) => connectedIds(neighbourId, edges, found),
        [...seen, startId]
      )

// An instrument solos itself. A voice plays through the instruments wired to it, so those are
// what soloing the voice keeps playing.
const instrumentsToKeep = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  nodeId: string
): string[] => {
  const target = nodes.find((node) => node.id === nodeId)
  if (target === undefined) {
    return []
  }
  if (isInstrument(target)) {
    return [nodeId]
  }
  const component = connectedIds(nodeId, edges)
  return nodes
    .filter((node) => isInstrument(node) && component.includes(node.id))
    .map(({ id }) => id)
}

/**
 * Whether the instruments behind a node are the only ones left playing, which is what Solo
 * leaves behind.
 * @param nodes - every node on the canvas
 * @param edges - every cable
 * @param nodeId - the instrument or voice to test
 * @returns true when those instruments play and every other instrument is muted
 */
export const isStrudelFlowSoloed = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  nodeId: string
): boolean => {
  const kept = instrumentsToKeep(nodes, edges, nodeId)
  const instruments = nodes.filter(isInstrument)
  return (
    kept.length > 0 &&
    instruments.length > kept.length &&
    instruments.every((node) => kept.includes(node.id) !== isInstrumentMuted(node))
  )
}

/**
 * The mute changes that solo an instrument or a voice, or end the solo when it is already on.
 * Solo is the existing mute flag on every instrument, so the code, the saved flow and playback
 * need no second state to agree on.
 * @param nodes - every node on the canvas
 * @param edges - every cable
 * @param nodeId - the instrument or voice that was soloed
 * @returns the instruments whose muted flag has to change, with the value it takes
 */
export const planStrudelFlowSolo = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  nodeId: string
): { nodeId: string; muted: boolean }[] => {
  const kept = instrumentsToKeep(nodes, edges, nodeId)
  const endsSolo = isStrudelFlowSoloed(nodes, edges, nodeId)
  return nodes
    .filter(isInstrument)
    .map((node) => ({ node, muted: endsSolo ? false : !kept.includes(node.id) }))
    .filter(({ node, muted }) => isInstrumentMuted(node) !== muted)
    .map(({ node, muted }) => ({ nodeId: node.id, muted }))
}

const escapeForPattern = (text: string): string => text.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')

// A declaration runs until the next line that starts in the first column with a word or a
// comment; a chained call or a closing bracket in the first column belongs to it.
const DECLARATION_PATTERN =
  /(?:^|\n)\s*(?:const|let|var)\s+([\w$]+)\s*=\s*([^\n]*(?:\n(?![\w$/])[^\n]*)*)/g
const IDENTIFIER_PATTERN = /[$A-Z_a-z][\w$]*/g
const MAX_VARIABLE_DEPTH = 4

const readDeclarations = (code: string): Map<string, string> =>
  new Map(Array.from(code.matchAll(DECLARATION_PATTERN), (match) => [match[1], match[2]]))

// A node written as `kick4` names its sound only through the setup line `const kick4 = s("bd*4")`.
const expandVariables = (
  text: string,
  declarations: Map<string, string>,
  depth = MAX_VARIABLE_DEPTH
): string =>
  depth === 0
    ? text
    : [...new Set(text.match(IDENTIFIER_PATTERN) ?? [])]
        .flatMap((identifier) => declarations.get(identifier) ?? [])
        .reduce(
          (expanded, declaration) =>
            `${expanded} ${expandVariables(declaration, declarations, depth - 1)}`,
          text
        )

const namesSound = (
  node: StrudelFlowNode,
  sound: string,
  declarations: Map<string, string>
): boolean =>
  new RegExp(`(?<![\\w-])${escapeForPattern(sound)}(?![\\w-])`).test(
    expandVariables(JSON.stringify(node.data), declarations)
  )

/**
 * The instruments that play a sound: those whose own settings name it, such as a Beats row or a
 * pattern, and those wired to a voice of it. A note written in a setup variable has no code range
 * on any node, so its lane is tied to the canvas by the sound it plays instead.
 * @param nodes - every node on the canvas
 * @param edges - every cable
 * @param sound - the sound a lane plays, such as `gm_clavinet` or `bd`
 * @param code - the program, whose `const` lines say what a variable a node uses plays
 * @returns the ids of those instruments, in canvas order
 */
export const findStrudelFlowInstrumentIdsBySound = (
  nodes: StrudelFlowNode[],
  edges: StrudelFlowEdge[],
  sound: string,
  code: string
): string[] => {
  const declarations = readDeclarations(code)
  const wiredIds = nodes
    .filter((node) => node.data.kind === 'voice' && node.data.sound === sound)
    .flatMap((voice) => connectedIds(voice.id, edges))
  return nodes
    .filter(
      (node) =>
        isInstrument(node) && (wiredIds.includes(node.id) || namesSound(node, sound, declarations))
    )
    .map(({ id }) => id)
}
