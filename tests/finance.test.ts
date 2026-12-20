import { churn, funnel, mixTotal, mrr, productStats, revenueByMonth, unitsToGoal, visitsNeeded } from '../src/domain/finance'
import { countdown, nextRace, p25WeekNumber, raceWhen, sortRaces, weeklyPost } from '../src/domain/project25'
import type { Athlete, Product, Race, RevenueEntry } from '../src/db/types'

const ath = (p: Partial<Athlete>): Athlete => ({ id: crypto.randomUUID(), name: 'x', targetRace: '', notes: '', paymentStatus: 'em_dia', active: true, ...p })

describe('finance', () => {
  it('computes MRR from active athletes only', () => {
    expect(mrr([ath({ monthly: 89 }), ath({ monthly: 149 }), ath({ monthly: 59, active: false })])).toBe(238)
  })

  it('groups revenue by month', () => {
    const e = (date: string, amount: number): RevenueEntry => ({ id: date + amount, date, amount, productId: 'p', note: '' })
    expect(revenueByMonth([e('2027-01-03', 89), e('2027-01-20', 39), e('2026-12-01', 89)])).toEqual([
      { month: '2027-01', total: 128 },
      { month: '2026-12', total: 89 },
    ])
  })

  it('counts subscriptions by active athletes and one-offs by sales, with spots left', () => {
    const marmotte: Product = { id: 'marmotte_ready', name: 'Marmotte Ready', kind: 'unico', price: 990, unit: '', spots: 5, description: '', order: 0 }
    const coaching: Product = { id: 'coaching', name: '1:1', kind: 'subscricao', price: 89, unit: '/mês', description: '', pack: 'coaching', order: 1 }
    const entries: RevenueEntry[] = [{ id: '1', date: '2027-01-02', productId: 'marmotte_ready', amount: 990, note: '' }]
    expect(productStats(marmotte, entries, [])).toEqual({ sold: 1, revenue: 990, spotsLeft: 4 })
    expect(productStats(coaching, [], [ath({ pack: 'coaching' }), ath({ pack: 'coaching', active: false })]).active).toBe(1)
  })

  it('computes monthly churn', () => {
    const list = [ath({ startDate: '2026-10-01' }), ath({ startDate: '2026-10-01', active: false, endDate: '2027-01-15' }), ath({ startDate: '2027-01-10' })]
    expect(churn(list, '2027-01')).toEqual({ lost: 1, base: 2, rate: 0.5 })
  })

  it('runs the funnel with the real Instagram numbers', () => {
    const r = funnel({ profileVisits: 5003, linkTapPct: 3.1, leadPct: 10, closePct: 80, avgPrice: 95 })
    expect(Math.round(r.taps)).toBe(155)
    expect(r.clients).toBeCloseTo(12.4, 1)
    expect(Math.round(r.mrrAdded)).toBe(1179)
    expect(visitsNeeded(10, { linkTapPct: 3.1, leadPct: 10, closePct: 80 })).toBe(4033)
  })

  it('shows that the example mix lands below €10k and how many athletes close the gap', () => {
    const total = mixTotal([
      { id: 'a', label: 'Atletas', qty: 60, price: 95 },
      { id: 'b', label: 'Planos', qty: 30, price: 39 },
      { id: 'c', label: 'Marmotte Ready', qty: 1, price: 990 },
      { id: 'd', label: 'Guided rides', qty: 15, price: 69 },
    ])
    expect(total).toBe(8895)
    expect(unitsToGoal(10_000, total, 95)).toBe(12)
    expect(unitsToGoal(10_000, 12_000, 95)).toBe(0)
  })
})

describe('Project 25', () => {
  const races: Race[] = [
    { id: 'm', name: 'La Marmotte', date: '2027-06-27', month: '2027-06', place: '', note: '' },
    { id: 's', name: 'Sierra Nevada Límite', month: '2027-05', place: '', note: '' },
    { id: 'g', name: 'Epic Gran Canaria', date: '2027-02-12', month: '2027-02', place: '', note: '' },
  ]
  it('sorts races and finds the next one', () => {
    expect(sortRaces(races).map((r) => r.id)).toEqual(['g', 's', 'm'])
    expect(nextRace(races, '2027-02-13')?.id).toBe('s')
    expect(countdown(races[2], '2027-01-01')).toBe(42)
    expect(raceWhen(races[1])).toBe('maio 2027 · data por confirmar')
  })
  it('numbers weeks from the launch week', () => {
    expect(p25WeekNumber('2026-12-28')).toBe(1)
    expect(p25WeekNumber('2027-01-04')).toBe(2)
  })
  it('writes the weekly watts & weight post with deltas', () => {
    const text = weeklyPost(
      { weekStart: '2027-01-04', ftp: 305, weight: 68.4, hours: 14, km: 380, notes: '' },
      { weekStart: '2026-12-28', ftp: 300, weight: 69, notes: '' },
      races[2],
      '2027-01-10',
    )
    expect(text).toContain('Project 25 · Week 2')
    expect(text).toContain('FTP 305 W (+5 W) · 68.4 kg (-0.6 kg) · 4.46 W/kg · 14 h · 380 km')
    expect(text).toContain('Epic Gran Canaria in 33 days.')
  })
})
