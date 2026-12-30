import { describe, expect, it } from 'vitest'
import { readCodeBlocks, toggleBlockMute } from './codeOutline'
import { STRUDEL_OUTLINE_LABEL_MAX_LENGTH } from './config'

describe('readCodeBlocks', () => {
  it('finds each $: pattern and labels it with the start of its code', () => {
    // Arrange
    const code = 'setcpm(120)\n\n$: s("bd*4")\n$: note("c3 e3").s("sawtooth")\n'

    // Act
    const blocks = readCodeBlocks(code)

    // Assert
    expect(blocks.map((block) => block.label)).toEqual(['s("bd*4")', 'note("c3 e3").s("sawtooth")'])
    expect(blocks.map((block) => block.startLine)).toEqual([3, 4])
  })

  it('names a block by its label when it has one', () => {
    // Act
    const [block] = readCodeBlocks('drums: s("bd sd")')

    // Assert
    expect(block.label).toBe('drums')
  })

  it('keeps a stack spread over several lines in one block', () => {
    // Arrange
    const code = '$: stack(\n  s("bd"),\n  s("hh")\n)\n$: s("sd")'

    // Act
    const blocks = readCodeBlocks(code)

    // Assert
    expect(blocks[0]).toMatchObject({ startLine: 1, endLine: 4 })
    expect(blocks[1]).toMatchObject({ startLine: 5, endLine: 5 })
  })

  it('ends a block at a blank line or at a statement of its own', () => {
    // Arrange
    const code = '$: s("bd")\n  .fast(2)\n\n$: s("sd")\nconst x = 1'

    // Act
    const blocks = readCodeBlocks(code)

    // Assert
    expect(blocks.map((block) => [block.startLine, block.endLine])).toEqual([
      [1, 2],
      [4, 4]
    ])
  })

  it('gives each block the offsets of its own text', () => {
    // Arrange
    const code = 'a: s("bd")\n.fast(2)\n\nb: s("sd")'

    // Act
    const blocks = readCodeBlocks(code)

    // Assert
    expect(code.slice(blocks[0].from, blocks[0].to)).toBe('a: s("bd")\n.fast(2)')
    expect(code.slice(blocks[1].from, blocks[1].to)).toBe('b: s("sd")')
  })

  it('reads a leading underscore as muted', () => {
    // Act
    const blocks = readCodeBlocks('_$: s("bd")\n$: s("sd")\n_pad: note("c3")')

    // Assert
    expect(blocks.map((block) => block.isMuted)).toEqual([true, false, true])
  })

  it('leaves out indented keys, object properties and code with no block', () => {
    // Arrange
    const code = 'const options = {\n  gain: 1,\n  speed: 2\n}\ns("bd")'

    // Act
    const blocks = readCodeBlocks(code)

    // Assert
    expect(blocks).toEqual([])
  })

  it('cuts a long label and falls back to the next line for an empty one', () => {
    // Act
    const [long] = readCodeBlocks(`$: ${'x'.repeat(100)}`)
    const [wrapped] = readCodeBlocks('$:\n  s("bd")')

    // Assert
    expect(long.label).toHaveLength(STRUDEL_OUTLINE_LABEL_MAX_LENGTH)
    expect(wrapped.label).toBe('s("bd")')
  })
})

describe('toggleBlockMute', () => {
  it('mutes a block by putting an underscore in front, and only that block', () => {
    // Arrange
    const code = '$: s("bd")\n$: s("sd")'
    const [, second] = readCodeBlocks(code)

    // Act
    const muted = toggleBlockMute(code, second)

    // Assert
    expect(muted).toBe('$: s("bd")\n_$: s("sd")')
  })

  it('unmutes it again', () => {
    // Arrange
    const code = '_drums: s("bd")'
    const [block] = readCodeBlocks(code)

    // Act
    const unmuted = toggleBlockMute(code, block)

    // Assert
    expect(unmuted).toBe('drums: s("bd")')
  })
})
