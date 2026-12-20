import { addDays, daysBetween, isOffTime, relativeDay, shortDate, toISODate, weekday } from '../src/domain/dates'

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
  it('uses the local date, not UTC', () => {
    expect(toISODate(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-20')
  })
  it('knows the weekday (20 dez 2026 is a Sunday)', () => {
    expect(weekday('2026-12-20')).toBe(0)
    expect(weekday('2026-12-26')).toBe(6)
  })
  it('formats short and relative dates in Portuguese', () => {
    expect(shortDate('2027-01-01')).toBe('1 jan')
    expect(relativeDay('2026-12-20', '2026-12-20')).toBe('hoje')
    expect(relativeDay('2026-12-21', '2026-12-20')).toBe('amanhã')
    expect(relativeDay('2026-12-17', '2026-12-20')).toBe('há 3 dias')
    expect(daysBetween('2026-12-20', '2027-01-01')).toBe(12)
  })
  it('treats Saturdays and after 21:00 as off time', () => {
    expect(isOffTime(new Date(2026, 11, 26, 10))).toBe(true) // Saturday
    expect(isOffTime(new Date(2026, 11, 21, 20, 59))).toBe(false)
    expect(isOffTime(new Date(2026, 11, 21, 21, 0))).toBe(true)
  })
})
