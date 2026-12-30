import { describe, expect, it } from 'vitest'
import { fineDragValue, useKnobGesture } from './knobGesture'

const RANGE = { min: 0, max: 1000, step: 1 }

const buildGesture = (defaultValue: number | undefined) => {
  const applied: number[] = []
  const gesture = useKnobGesture({
    readRange: () => RANGE,
    readValue: () => 400,
    readDefaultValue: () => defaultValue,
    applyValue: (value) => applied.push(value)
  })
  return { applied, gesture }
}

describe('fineDragValue', () => {
  it.each([
    { deltaPixels: 0, expected: 400 },
    { deltaPixels: 160, expected: 500 },
    { deltaPixels: -160, expected: 300 },
    { deltaPixels: 16, expected: 410 },
    { deltaPixels: 100000, expected: 1000 },
    { deltaPixels: -100000, expected: 0 }
  ])('moves a $deltaPixels pixel drag to $expected', ({ deltaPixels, expected }) => {
    const value = fineDragValue({ ...RANGE, startValue: 400, deltaPixels })

    expect(value).toBe(expected)
  })

  it('snaps to the step of the knob', () => {
    const value = fineDragValue({ min: 0, max: 1, step: 0.25, startValue: 0.5, deltaPixels: 80 })

    expect(value).toBe(0.5)
  })
})

describe('useKnobGesture', () => {
  it('returns the knob to its default on double-click', () => {
    const { applied, gesture } = buildGesture(250)

    gesture.listeners.dblclick()

    expect(applied).toEqual([250])
  })

  it('leaves a knob with no default alone on double-click', () => {
    const { applied, gesture } = buildGesture(undefined)

    gesture.listeners.dblclick()

    expect(applied).toEqual([])
  })

  it('moves in fine steps while Shift is held and stops when the pointer is released', () => {
    const { applied, gesture } = buildGesture(250)

    gesture.listeners.pointerdown(new MouseEvent('pointerdown', { shiftKey: true, clientX: 100 }))
    gesture.listeners.pointermove(new MouseEvent('pointermove', { clientX: 260 }))
    gesture.listeners.pointerup()
    gesture.listeners.pointermove(new MouseEvent('pointermove', { clientX: 400 }))

    expect(applied).toEqual([500])
    expect(gesture.isDragging.value).toBe(false)
  })

  it('does not take over a normal drag, which the range input handles itself', () => {
    const { applied, gesture } = buildGesture(250)

    gesture.listeners.pointerdown(new MouseEvent('pointerdown', { clientX: 100 }))
    gesture.listeners.pointermove(new MouseEvent('pointermove', { clientX: 260 }))

    expect(applied).toEqual([])
    expect(gesture.isDragging.value).toBe(true)
  })
})
