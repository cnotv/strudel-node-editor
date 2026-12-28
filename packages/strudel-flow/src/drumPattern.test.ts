import { describe, expect, it } from 'vitest'
import {
  readStrudelFlowDrumSound,
  readStrudelFlowDrumSteps,
  writeStrudelFlowDrumSteps
} from './drumPattern'

const hitSteps = (bar: (string | null)[]): number[] =>
  bar.flatMap((word, step) => (word === null ? [] : [step]))

describe('readStrudelFlowDrumSteps', () => {
  it.each([
    ['four on the floor', 'bd*4', [[0, 4, 8, 12]]],
    ['an offbeat hat', '[~ oh]*4', [[2, 6, 10, 14]]],
    ['a sixteenth line', 'hh*16', [Array.from({ length: 16 }, (_, step) => step)]],
    ['eight written steps', '~ ~ ~ rim ~ ~ rim ~', [[6, 12]]]
  ])('shows %s as the steps it hits', (_name, pattern, expected) => {
    // Act
    const bars = readStrudelFlowDrumSteps(pattern)

    // Assert
    expect(bars?.map(hitSteps)).toEqual(expected)
  })

  it('splits an alternating hit into one bar for each alternative', () => {
    // Act
    const bars = readStrudelFlowDrumSteps('~ cp ~ [cp ~ ~ <~ cp>]')

    // Assert
    expect(bars?.map(hitSteps)).toEqual([
      [4, 12],
      [4, 12, 15]
    ])
  })

  it('spans eight bars for a hit that comes once in eight', () => {
    // Act
    const bars = readStrudelFlowDrumSteps('<cr ~!7>')

    // Assert
    expect(bars?.map(hitSteps)).toEqual([[0], ...Array.from({ length: 7 }, () => [])])
  })

  it('reads a roll that gets busier each bar', () => {
    // Act
    const bars = readStrudelFlowDrumSteps('<~!6 sd*8 sd*16>')

    // Assert
    expect(bars?.map((bar) => hitSteps(bar).length)).toEqual([0, 0, 0, 0, 0, 0, 8, 16])
  })

  it.each([
    ['stacked hits', '[bd, hh]'],
    ['a triplet', 'bd*3'],
    ['a probability', 'bd?']
  ])('gives up on %s, which steps cannot show', (_name, pattern) => {
    // Act
    const bars = readStrudelFlowDrumSteps(pattern)

    // Assert
    expect(bars).toBeNull()
  })
})

describe('writeStrudelFlowDrumSteps', () => {
  it('writes a bar as sixteen steps and reads it back', () => {
    // Arrange
    const bars = readStrudelFlowDrumSteps('bd*4') ?? []

    // Act
    const written = writeStrudelFlowDrumSteps(bars)

    // Assert
    expect(written).toBe('bd ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~')
    expect(readStrudelFlowDrumSteps(written)).toEqual(bars)
  })

  it('writes several bars as an alternation and reads them back', () => {
    // Arrange
    const bars = readStrudelFlowDrumSteps('~ cp ~ [cp ~ ~ <~ cp>]') ?? []

    // Act
    const written = writeStrudelFlowDrumSteps(bars)

    // Assert
    expect(readStrudelFlowDrumSteps(written)).toEqual(bars)
  })
})

describe('readStrudelFlowDrumSound', () => {
  it.each([
    ['bd*4', 'bd'],
    ['~ cp ~ [cp ~ ~ <~ cp>]', 'cp'],
    ['<~!6 sd*8 sd*16>', 'sd'],
    ['bd hh', null]
  ])('finds the sound of %s', (pattern, sound) => {
    // Act
    const found = readStrudelFlowDrumSound(pattern)

    // Assert
    expect(found).toBe(sound)
  })
})
