import type { StrudelFlowMeasuredNode, StrudelFlowPartGroup } from './types'

const PANEL_GAP = 32

/**
 * Puts the panels one under another in lane order, because an Arrange node reads its lanes from
 * where the parts' last nodes sit, so a panel pushed above the one before it would swap lanes.
 * @param groups - the parts, in lane order
 * @param nodes - every node on the canvas with its measured size, a panel having its part's id
 * @returns the same nodes, each panel moved down just far enough to clear the one before it
 */
export const stackStrudelFlowPartPanels = <Node extends StrudelFlowMeasuredNode>(
  groups: StrudelFlowPartGroup[],
  nodes: Node[]
): Node[] => {
  const panels = groups.flatMap((group) => nodes.filter((node) => node.id === group.id))
  const settled = panels.reduce<Node[]>((placed, panel) => {
    const previous = placed[placed.length - 1]
    const minimumTop =
      previous === undefined
        ? panel.position.y
        : previous.position.y + previous.dimensions.height + PANEL_GAP
    return [
      ...placed,
      { ...panel, position: { x: panel.position.x, y: Math.max(panel.position.y, minimumTop) } }
    ]
  }, [])
  return nodes.map((node) => settled.find((panel) => panel.id === node.id) ?? node)
}
