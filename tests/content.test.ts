import { buildWeekPlan, isEpisodeDay, pillarPerformance, quotaProgress, weekStart } from '../src/domain/content'
import { caseStudyTitle, ftpGain, ftpSeries, monthsSpan, wkg } from '../src/domain/athletes'
import { seedAthletes } from '../src/db/seed'
import type { ContentSlot } from '../src/db/types'

describe('content plan', () => {
  it('finds the Monday of a week', () => {
    expect(weekStart('2026-12-20')).toBe('2026-12-14') // Sunday
    expect(weekStart('2026-12-21')).toBe('2026-12-21')
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
  })

  it('builds the standard week', () => {
    const plan = buildWeekPlan('2027-01-04')
    const count = (f: (s: ContentSlot) => boolean) => plan.filter(f).length
    expect(count((s) => s.platform === 'ig' && s.format === 'reel' && s.time === '18:00')).toBe(7)
    expect(count((s) => s.platform === 'ig' && s.format === 'reel' && s.time === '12:00')).toBe(3)
    expect(count((s) => s.format === 'carrossel')).toBe(2)
    expect(count((s) => s.platform === 'tiktok' && s.time === '19:00')).toBe(7)
    expect(new Set(plan.map((s) => s.id)).size).toBe(plan.length)
  })

  it('meets every pillar quota with the default week', () => {
    for (const r of quotaProgress(buildWeekPlan('2027-01-04'))) {
      expect(r.count).toBeGreaterThanOrEqual(r.min)
      expect(r.count).toBeLessThanOrEqual(r.max)
    }
  })

  it('puts a YouTube episode on 1 Jan 2027 and every 2 weeks after', () => {
    expect(isEpisodeDay('2027-01-01')).toBe(true)
    expect(isEpisodeDay('2027-01-08')).toBe(false)
    expect(isEpisodeDay('2027-01-15')).toBe(true)
    expect(isEpisodeDay('2026-12-18')).toBe(false)
    expect(buildWeekPlan('2026-12-28').some((s) => s.platform === 'youtube' && s.date === '2027-01-01')).toBe(true)
    expect(buildWeekPlan('2027-01-04').some((s) => s.platform === 'youtube')).toBe(false)
  })

  it('averages metrics of published posts by pillar', () => {
    const [a, b, c] = buildWeekPlan('2027-01-04').filter((s) => s.pillar === 'educativo')
    const rows = pillarPerformance([
      { ...a, status: 'publicado', metrics: { views: 1000, comments: 10, dms: 2 } },
      { ...b, status: 'publicado', metrics: { views: 3000, comments: 30, dms: 1 } },
      { ...c, status: 'agendado', metrics: { views: 99999 } },
    ])
    expect(rows).toEqual([{ pillar: 'educativo', posts: 2, avgViews: 2000, avgComments: 20, dms: 3 }])
  })
})

describe('athletes', () => {
  const jacob = seedAthletes.find((a) => a.name === 'Jacob')!
  it('uses start/current FTP when there are no dated tests', () => {
    expect(ftpSeries(jacob, []).map((p) => p.ftp)).toEqual([220, 300])
    expect(ftpGain(jacob)).toEqual({ watts: 80, pct: 36 })
  })
  it('uses dated tests when present', () => {
    const tests = [
      { id: '2', athleteId: jacob.id, date: '2026-12-01', ftp: 300 },
      { id: '1', athleteId: jacob.id, date: '2026-09-01', ftp: 220 },
      { id: 'x', athleteId: 'other', date: '2026-10-01', ftp: 999 },
    ]
    expect(ftpSeries(jacob, tests).map((p) => p.ftp)).toEqual([220, 300])
    expect(monthsSpan(tests.slice(0, 2))).toBe(3)
  })
  it('writes the case-study title', () => {
    expect(caseStudyTitle(jacob)).toBe("Jacob: 220 → 300 W in 3 months. Here's what we changed.")
    expect(wkg(300, 72)).toBe('4.17')
    expect(wkg(300)).toBeNull()
  })
})
