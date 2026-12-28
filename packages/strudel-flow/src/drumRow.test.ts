import { describe, expect, it } from 'vitest'
import {
  readStrudelFlowDrumExtras,
  readStrudelFlowDrumLevel,
  writeStrudelFlowDrumExtras,
  writeStrudelFlowDrumNumber,
  writeStrudelFlowDrumSignal
} from './drumRow'

describe('readStrudelFlowDrumLevel', () => {
  it('reads a plain number as a knob', () => {
    // Act
    const level = readStrudelFlowDrumLevel('.95')

    // Assert
    expect(level).toEqual({ kind: 'number', value: 0.95 })
  })

  it('reads a quoted pattern as a level on each step', () => {
    // Act
    const level = readStrudelFlowDrumLevel('"[.12 .08 .22 .1]*4"')

    // Assert
    expect(level.kind === 'steps' ? level.bars[0]?.slice(0, 5) : null).toEqual([
      0.12, 0.08, 0.22, 0.1, 0.12
    ])
  })

  it('leaves a signal it cannot draw as text', () => {
    // Act
    const level = readStrudelFlowDrumLevel('perlin.range(.2, .55)')

    // Assert
    expect(level).toEqual({ kind: 'text' })
  })
})

describe('drum extras', () => {
  it('reads known numeric calls as knobs and writes them back as written', () => {
    // Arrange
    const extras = '.delay(.3).delaytime(.352)'

    // Act
    const knobs = readStrudelFlowDrumExtras(extras)

    // Assert
    expect(knobs).toEqual([
      { name: 'delay', value: 0.3 },
      { name: 'delaytime', value: 0.352 }
    ])
    expect(writeStrudelFlowDrumExtras(knobs ?? [])).toBe(extras)
  })

  it.each([
    ['an unknown call', '.lpf(300)'],
    ['a pattern argument', '.room("<.2 .4>")']
  ])('leaves %s as text', (_name, extras) => {
    // Act
    const knobs = readStrudelFlowDrumExtras(extras)

    // Assert
    expect(knobs).toBeNull()
  })

  it('writes a number without a leading zero', () => {
    // Act
    const written = writeStrudelFlowDrumNumber(0.45)

    // Assert
    expect(written).toBe('.45')
  })
})

describe('a swept drum level', () => {
  it('reads a signal range as a wave and two knobs', () => {
    // Act
    const level = readStrudelFlowDrumLevel('saw.range(.2, .55)')

    // Assert
    expect(level).toEqual({ kind: 'signal', wave: 'saw', low: 0.2, high: 0.55 })
  })

  it('writes it back as the song writes it', () => {
    // Act
    const written = writeStrudelFlowDrumSignal('sine', 0.2, 0.55)

    // Assert
    expect(written).toBe('sine.range(.2, .55)')
  })

  it('leaves a signal with more calls chained on as text', () => {
    // Act
    const level = readStrudelFlowDrumLevel('saw.range(.2, .55).slow(4)')

    // Assert
    expect(level).toEqual({ kind: 'text' })
  })
})
