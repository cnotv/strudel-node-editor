import { beforeEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { STRUDEL_SECTION_MARKERS_STORAGE_KEY } from './config'
import { useSectionMarkers } from './useSectionMarkers'

describe('useSectionMarkers', () => {
  beforeEach(() => localStorage.clear())

  it('keeps each song its own markers and remembers them', () => {
    // Arrange
    const songId = ref('a')
    const { markers, addMarker } = useSectionMarkers(songId)

    // Act
    addMarker(4, 'Drop')
    const forA = markers.value
    songId.value = 'b'
    const forB = markers.value

    // Assert
    expect(forA).toEqual([{ bar: 4, name: 'Drop' }])
    expect(forB).toEqual([])
    expect(JSON.parse(localStorage.getItem(STRUDEL_SECTION_MARKERS_STORAGE_KEY) ?? '{}')).toEqual({
      a: [{ bar: 4, name: 'Drop' }]
    })
  })

  it('removes a marker', () => {
    // Arrange
    const { markers, addMarker, removeMarker } = useSectionMarkers(ref('a'))
    addMarker(0, 'Intro')
    addMarker(4, 'Drop')

    // Act
    removeMarker(0)

    // Assert
    expect(markers.value).toEqual([{ bar: 4, name: 'Drop' }])
  })

  it('picks up the markers of an earlier visit', () => {
    // Arrange
    localStorage.setItem(STRUDEL_SECTION_MARKERS_STORAGE_KEY, '{"a":[{"bar":2,"name":"Break"}]}')

    // Act
    const { markers } = useSectionMarkers(ref('a'))

    // Assert
    expect(markers.value).toEqual([{ bar: 2, name: 'Break' }])
  })
})
