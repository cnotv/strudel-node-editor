import { describe, expect, it } from 'vitest'
import { STRUDEL_SECTION_NAME_MAX_LENGTH } from '../config'
import {
  addSectionMarker,
  markersWithin,
  readStoredSectionMarkers,
  removeSectionMarker
} from './sectionMarkers'

describe('addSectionMarker', () => {
  it('keeps the markers in bar order', () => {
    // Act
    const markers = addSectionMarker(addSectionMarker([], 8, 'Drop'), 0, 'Intro')

    // Assert
    expect(markers).toEqual([
      { bar: 0, name: 'Intro' },
      { bar: 8, name: 'Drop' }
    ])
  })

  it('renames the marker already at that bar instead of adding a second', () => {
    // Act
    const markers = addSectionMarker([{ bar: 4, name: 'Verse' }], 4, 'Chorus')

    // Assert
    expect(markers).toEqual([{ bar: 4, name: 'Chorus' }])
  })

  it('trims the name, cuts a long one, and ignores a blank one', () => {
    // Act
    const trimmed = addSectionMarker([], 1, '  Break  ')
    const cut = addSectionMarker([], 1, 'x'.repeat(100))
    const blank = addSectionMarker([], 1, '   ')

    // Assert
    expect(trimmed[0].name).toBe('Break')
    expect(cut[0].name).toHaveLength(STRUDEL_SECTION_NAME_MAX_LENGTH)
    expect(blank).toEqual([])
  })
})

describe('removeSectionMarker', () => {
  it('takes out only the marker at that bar', () => {
    // Act
    const markers = removeSectionMarker(
      [
        { bar: 0, name: 'Intro' },
        { bar: 8, name: 'Drop' }
      ],
      0
    )

    // Assert
    expect(markers).toEqual([{ bar: 8, name: 'Drop' }])
  })
})

describe('markersWithin', () => {
  it('drops the markers a shorter song no longer reaches', () => {
    // Act
    const markers = markersWithin(
      [
        { bar: 0, name: 'Intro' },
        { bar: 8, name: 'Drop' }
      ],
      8
    )

    // Assert
    expect(markers).toEqual([{ bar: 0, name: 'Intro' }])
  })
})

describe('readStoredSectionMarkers', () => {
  it.each([
    [null, {}],
    ['not json', {}],
    ['[]', {}],
    ['{"a":[{"bar":2,"name":"Drop"}]}', { a: [{ bar: 2, name: 'Drop' }] }],
    [
      '{"a":[{"bar":-1,"name":"x"},{"bar":1.5,"name":"y"},{"bar":3,"name":""},{"bar":4}]}',
      { a: [] }
    ],
    ['{"a":"nope"}', { a: [] }]
  ])('reads %j as %j', (stored, expected) => {
    // Act
    const markers = readStoredSectionMarkers(stored)

    // Assert
    expect(markers).toEqual(expected)
  })
})
