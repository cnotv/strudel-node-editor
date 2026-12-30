import { STRUDEL_FLOW_MINIMAP_COLORS, STRUDEL_FLOW_MINIMAP_FALLBACK_COLOR } from './config'

type MinimapNode = { type?: string; data?: { kind?: unknown } }

const colorForName = (name: unknown): string | undefined =>
  typeof name === 'string' && name in STRUDEL_FLOW_MINIMAP_COLORS
    ? STRUDEL_FLOW_MINIMAP_COLORS[name as keyof typeof STRUDEL_FLOW_MINIMAP_COLORS]
    : undefined

/**
 * The colour a node takes on the minimap. A part panel is told apart by its node type, every
 * other node by its kind, and anything unrecognised gets a neutral tone rather than no mark.
 * @param node - a canvas node
 * @returns a pastel hex colour
 */
export const readStrudelFlowMinimapColor = (node: MinimapNode): string =>
  colorForName(node.type) ?? colorForName(node.data?.kind) ?? STRUDEL_FLOW_MINIMAP_FALLBACK_COLOR
