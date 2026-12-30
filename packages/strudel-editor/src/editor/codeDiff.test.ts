import { describe, expect, it } from 'vitest'
import { countChangedLines, diffLines } from './codeDiff'

const summarise = (before: string, after: string): string[] =>
  diffLines(before, after).map(
    (row) => `${row.kind}:${row.beforeNumber ?? '-'}:${row.afterNumber ?? '-'}`
  )

describe('diffLines', () => {
  it('shows identical code as untouched lines', () => {
    // Act
    const rows = diffLines('a\nb', 'a\nb')

    // Assert
    expect(rows.every((row) => row.kind === 'same')).toBe(true)
    expect(rows).toHaveLength(2)
  })

  it('shows a line added in the middle with the numbers of both sides', () => {
    // Act
    const rows = summarise('a\nc', 'a\nb\nc')

    // Assert
    expect(rows).toEqual(['same:1:1', 'added:-:2', 'same:2:3'])
  })

  it('shows a removed line', () => {
    // Act
    const rows = summarise('a\nb\nc', 'a\nc')

    // Assert
    expect(rows).toEqual(['same:1:1', 'removed:2:-', 'same:3:2'])
  })

  it('pairs a rewritten line as one changed row holding both texts', () => {
    // Act
    const [first, changed, last] = diffLines('a\nold\nc', 'a\nnew\nc')

    // Assert
    expect(first.kind).toBe('same')
    expect(changed).toEqual({
      kind: 'changed',
      beforeNumber: 2,
      beforeText: 'old',
      afterNumber: 2,
      afterText: 'new'
    })
    expect(last.kind).toBe('same')
  })

  it('pairs what it can of an uneven rewrite and leaves the rest alone', () => {
    // Act
    const rows = summarise('a\nx\nz', 'a\ny\nz\nw').slice(0, 3)

    // Assert
    expect(rows[0]).toBe('same:1:1')
    expect(rows[1]).toBe('changed:2:2')
  })

  it('keeps the numbers right after an early insertion', () => {
    // Act
    const rows = summarise('a\nb\nc\nd', 'a\nnew1\nnew2\nb\nc\nd')

    // Assert
    expect(rows).toEqual(['same:1:1', 'added:-:2', 'added:-:3', 'same:2:4', 'same:3:5', 'same:4:6'])
  })

  it('adds to code that was empty and clears code to nothing', () => {
    // Act
    const added = diffLines('', 'a\nb')
    const cleared = diffLines('a\nb', '')

    // Assert
    expect(added.map((row) => row.kind)).toEqual(['changed', 'added'])
    expect(cleared.map((row) => row.kind)).toEqual(['changed', 'removed'])
  })

  it('shows one block when the changed part is too large to compare line by line', () => {
    // Arrange
    const before = Array.from({ length: 600 }, (_, index) => `before ${index}`).join('\n')
    const after = Array.from({ length: 600 }, (_, index) => `after ${index}`).join('\n')

    // Act
    const rows = diffLines(before, after)

    // Assert
    expect(rows).toHaveLength(600)
    expect(rows.every((row) => row.kind === 'changed')).toBe(true)
  })
})

describe('countChangedLines', () => {
  it('counts a changed line on both sides and a new line once', () => {
    // Arrange
    const rows = diffLines('a\nold\nc', 'a\nnew\nextra\nc')

    // Act
    const counts = countChangedLines(rows)

    // Assert
    expect(counts).toEqual({ addedCount: 2, removedCount: 1 })
  })
})
