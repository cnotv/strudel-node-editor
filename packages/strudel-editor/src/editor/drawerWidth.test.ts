import { describe, expect, it } from 'vitest'
import { clampDrawerWidth, readBeatsPerMinute } from './drawerWidth'

describe('clampDrawerWidth', () => {
  it('keeps a width that fits as it is', () => {
    expect(clampDrawerWidth(400, 1440)).toBe(400)
  })

  it('stops a panel too narrow to read', () => {
    expect(clampDrawerWidth(50, 1440)).toBe(288)
  })

  it('stops a panel from taking more than its share of a narrow window', () => {
    expect(clampDrawerWidth(900, 1000)).toBe(600)
  })

  it('stops a panel from passing the maximum on a wide window', () => {
    expect(clampDrawerWidth(2000, 3000)).toBe(640)
  })
})

describe('readBeatsPerMinute', () => {
  it('turns cycles per second into beats per minute', () => {
    expect(readBeatsPerMinute(0.5, 4)).toBe(120)
  })
})
