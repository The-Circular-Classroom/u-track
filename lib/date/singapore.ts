const SINGAPORE_OFFSET_MS = 8 * 60 * 60 * 1000

export function getSingaporeCalendarYear(date: Date = new Date()): number {
  return new Date(date.getTime() + SINGAPORE_OFFSET_MS).getUTCFullYear()
}

export function getSingaporeCalendarYearRange(year: number): { start: Date; end: Date } {
  return {
    start: new Date(Date.UTC(year, 0, 1) - SINGAPORE_OFFSET_MS),
    end: new Date(Date.UTC(year + 1, 0, 1) - SINGAPORE_OFFSET_MS),
  }
}
