import { describe, expect, it } from 'vitest'
import { readCurrentSong } from './currentSong'
import type { StrudelExample } from './types'

const funkSong: StrudelExample = { id: 'funk', label: 'Uptown Strut', code: 's("bd")' }

describe('readCurrentSong', () => {
  it('names the listed song whose code is on screen', () => {
    expect(readCurrentSong(funkSong, 's("bd")')).toEqual({ name: 'Uptown Strut', isEdited: false })
  })

  it('says the song is edited once the code differs', () => {
    expect(readCurrentSong(funkSong, 's("bd sd")')).toEqual({
      name: 'Uptown Strut',
      isEdited: true
    })
  })

  it('ignores whitespace at the ends when comparing the code', () => {
    expect(readCurrentSong(funkSong, '\n s("bd") \n')).toEqual({
      name: 'Uptown Strut',
      isEdited: false
    })
  })

  it('has no song when none is loaded', () => {
    expect(readCurrentSong(undefined, 's("bd")')).toBeNull()
  })
})
