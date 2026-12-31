import { describe, expect, it } from 'vitest'
import { getSingaporeCalendarYear, getSingaporeCalendarYearRange } from './singapore'

describe('Singapore calendar year', () => {
  it('uses UTC instants corresponding to Singapore midnight on Jan 1', () => {
    const range = getSingaporeCalendarYearRange(2026)
    expect(range.start.toISOString()).toBe('2025-12-31T16:00:00.000Z')
    expect(range.end.toISOString()).toBe('2026-12-31T16:00:00.000Z')
  })

  it('determines the year in Singapore time', () => {
    expect(getSingaporeCalendarYear(new Date('2025-12-31T16:30:00.000Z'))).toBe(2026)
  })
})
