import type { StrudelFlowBox, StrudelFlowGuides } from './types'

type Line = { position: number; offset: number }

// The start, middle and end of a box along one axis, each with how far it is from the start.
const readLines = (start: number, size: number): Line[] => [
  { position: start, offset: 0 },
  { position: start + size / 2, offset: size / 2 },
  { position: start + size, offset: size }
]

type Nearest = { guide: number | null; snap: number }

const NO_MATCH: Nearest = { guide: null, snap: 0 }

const findNearest = (movingLines: Line[], otherLines: Line[], threshold: number): Nearest =>
  movingLines
    .flatMap((moving) =>
      otherLines.map((other) => ({ guide: other.position, snap: other.position - moving.position }))
    )
    .filter(({ snap }) => Math.abs(snap) <= threshold)
    .reduce<Nearest>(
      (best, candidate) =>
        best.guide === null || Math.abs(candidate.snap) < Math.abs(best.snap) ? candidate : best,
      NO_MATCH
    )

const nearestOnAxis = (
  moving: StrudelFlowBox,
  others: StrudelFlowBox[],
  axis: 'x' | 'y',
  threshold: number
): Nearest => {
  const size = axis === 'x' ? 'width' : 'height'
  const movingLines = readLines(moving[axis], moving[size])
  return others
    .map((other) => findNearest(movingLines, readLines(other[axis], other[size]), threshold))
    .reduce<Nearest>(
      (best, candidate) =>
        candidate.guide !== null &&
        (best.guide === null || Math.abs(candidate.snap) < Math.abs(best.snap))
          ? candidate
          : best,
      NO_MATCH
    )
}

/**
 * Finds where a dragged node lines up with the others: its left, centre or right edge against
 * theirs, and its top, middle or bottom the same way. Only a line within the threshold
 * counts, and on each axis the closest one wins, so the guides never fight each other.
 * @param moving - the dragged node's box
 * @param others - the boxes of every other node
 * @param threshold - how close a line must be to count, in canvas units
 * @returns the guide lines to draw and the moves that put the node exactly on them
 */
export const findStrudelFlowGuides = (
  moving: StrudelFlowBox,
  others: StrudelFlowBox[],
  threshold: number
): StrudelFlowGuides => {
  const horizontal = nearestOnAxis(moving, others, 'x', threshold)
  const vertical = nearestOnAxis(moving, others, 'y', threshold)
  return {
    guideX: horizontal.guide,
    guideY: vertical.guide,
    snapX: horizontal.snap,
    snapY: vertical.snap
  }
}
