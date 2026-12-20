import { changeStage, completeFollowup, conversionByMonth, conversionByOrigin, dueLeads, dueStep, newLead } from '../src/domain/leads'
import type { Lead } from '../src/db/types'

const T0 = '2026-12-20T10:00:00.000Z'
const base = (p: Partial<Lead> = {}) => newLead({ name: 'Bruno P.', ...p }, T0)

describe('follow-up sequence', () => {
  it('starts D+3, D+7, D+14 when a lead moves to "A pensar"', () => {
    const l = changeStage(base(), 'a_pensar', '2026-12-20', T0)
    expect(l.thinkingSince).toBe('2026-12-20')
    expect(l.sequence.map((s) => [s.day, s.due])).toEqual([
      [3, '2026-12-23'],
      [7, '2026-12-27'],
      [14, '2027-01-03'],
    ])
    expect(l.nextAction).toBe('Follow-up D+3')
    expect(l.nextActionDate).toBe('2026-12-23')
    expect(l.stageHistory.map((h) => h.stage)).toEqual(['contacto', 'a_pensar'])
  })

  it('moves to the next step when one is sent', () => {
    let l = changeStage(base(), 'a_pensar', '2026-12-20', T0)
    l = completeFollowup(l, 3, T0)
    expect(l.nextAction).toBe('Follow-up D+7')
    expect(l.nextActionDate).toBe('2026-12-27')
    l = completeFollowup(completeFollowup(l, 7, T0), 14, T0)
    expect(l.nextAction).toMatch(/Sequência terminada/)
  })

  it('only shows a due step once its date arrives', () => {
    const l = changeStage(base(), 'a_pensar', '2026-12-20', T0)
    expect(dueStep(l, '2026-12-22')).toBeUndefined()
    expect(dueStep(l, '2026-12-23')?.day).toBe(3)
    expect(dueStep(l, '2026-12-30')?.day).toBe(3) // overdue still shows the first open step
  })

  it('clears the next action when a lead becomes a client or is lost', () => {
    const l = changeStage(changeStage(base(), 'a_pensar', '2026-12-20', T0), 'cliente', '2026-12-21', T0)
    expect(l.nextActionDate).toBeUndefined()
    expect(changeStage(l, 'cliente', '2026-12-22', T0)).toBe(l)
  })
})

describe('dueLeads', () => {
  it('lists active leads with a date on or before today, oldest first', () => {
    const leads = [
      base({ id: 'a', nextActionDate: '2026-12-21' }),
      base({ id: 'b', nextActionDate: '2026-12-19' }),
      base({ id: 'c', nextActionDate: '2026-12-20' }),
      base({ id: 'd', nextActionDate: '2026-12-18', stage: 'cliente' }),
      base({ id: 'e' }),
    ]
    expect(dueLeads(leads, '2026-12-20').map((l) => l.id)).toEqual(['b', 'c'])
  })
})

describe('conversion', () => {
  it('groups by origin and by month', () => {
    const leads = [
      base({ origin: 'outreach', stage: 'cliente' }),
      base({ origin: 'outreach', stage: 'perdido' }),
      base({ origin: 'outreach' }),
      base({ origin: 'tiktok', stage: 'cliente', createdAt: '2027-01-05T10:00:00Z' }),
    ]
    const byOrigin = conversionByOrigin(leads)
    expect(byOrigin.find((r) => r.key === 'outreach')).toMatchObject({ total: 3, clients: 1, lost: 1, open: 1 })
    expect(byOrigin.find((r) => r.key === 'tiktok')?.rate).toBe(1)
    expect(conversionByMonth(leads).map((r) => [r.key, r.total])).toEqual([
      ['2027-01', 1],
      ['2026-12', 3],
    ])
  })
})
