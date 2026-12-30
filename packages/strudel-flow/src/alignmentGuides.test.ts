import { describe, expect, it } from 'vitest'
import { findStrudelFlowGuides } from './alignmentGuides'

const THRESHOLD = 8
const box = (x: number, y: number, width = 100, height = 60) => ({ x, y, width, height })

describe('findStrudelFlowGuides', () => {
  it('reports nothing when no edge or centre is close', () => {
    const guides = findStrudelFlowGuides(box(0, 0), [box(400, 400)], THRESHOLD)

    expect(guides).toEqual({ guideX: null, guideY: null, snapX: 0, snapY: 0 })
  })

  it('lines the left edges up and says how far to move', () => {
    const guides = findStrudelFlowGuides(box(205, 0), [box(200, 300)], THRESHOLD)

    expect(guides.guideX).toBe(200)
    expect(guides.snapX).toBe(-5)
  })

  it('lines a centre up with another centre', () => {
    const guides = findStrudelFlowGuides(box(0, 0, 100, 60), [box(-20, 300, 140, 60)], THRESHOLD)

    expect(guides.guideX).toBe(50)
    expect(guides.snapX).toBe(0)
  })

  it('matches the right edge of one against the left edge of another', () => {
    const guides = findStrudelFlowGuides(box(103, 0), [box(200, 0)], THRESHOLD)

    expect(guides.guideX).toBe(200)
    expect(guides.snapX).toBe(-3)
  })

  it('keeps the closest line on each axis independently', () => {
    const guides = findStrudelFlowGuides(box(0, 0), [box(6, 400), box(300, 2)], THRESHOLD)

    expect(guides.guideX).toBe(6)
    expect(guides.snapX).toBe(6)
    expect(guides.guideY).toBe(2)
    expect(guides.snapY).toBe(2)
  })

  it('ignores a line just outside the threshold', () => {
    const guides = findStrudelFlowGuides(box(0, 0), [box(9, 400)], THRESHOLD)

    expect(guides.guideX).toBeNull()
  })

  it('reaches further when the threshold is larger, as it is when zoomed out', () => {
    const guides = findStrudelFlowGuides(box(0, 0), [box(30, 400)], 40)

    expect(guides.guideX).toBe(30)
  })
})
