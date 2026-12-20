import { CoachDB } from '../src/db/db'
import { seedIfEmpty, seedLeads } from '../src/db/seed'
import { exportBackup, importBackup, parseBackup } from '../src/db/backup'
import { dueLeads } from '../src/domain/leads'

let n = 0
const freshDB = () => new CoachDB(`test-${++n}`)

describe('seed', () => {
  it('loads the 7 leads from the 20 Dec DMs, once', async () => {
    const db = freshDB()
    expect(await seedIfEmpty(db)).toBe(true)
    expect(await seedIfEmpty(db)).toBe(false)
    expect(await db.leads.count()).toBe(7)
    expect(await db.templates.where('key').equals('followup_d3').count()).toBe(1)
    expect((await db.athletes.toArray()).map((a) => a.name).sort()).toEqual(['Hugo', 'Igor', 'Jacob'])
  })
  it('puts Guilherme and Rogério in the follow-up sequence (D+3 = 23 dez)', () => {
    const thinking = seedLeads().filter((l) => l.stage === 'a_pensar')
    expect(thinking.map((l) => l.name)).toEqual(['Guilherme R.', 'Rogério N.'])
    expect(thinking.every((l) => l.nextActionDate === '2026-12-23')).toBe(true)
    expect(dueLeads(seedLeads(), '2026-12-20').map((l) => l.name)).toEqual(['Ricardo D.', 'Bruno P.', 'Cristiano M.'])
  })
})

describe('backup', () => {
  it('round-trips all data through JSON', async () => {
    const a = freshDB()
    await seedIfEmpty(a)
    const json = JSON.stringify(await exportBackup(a))
    const b = freshDB()
    await b.leads.put({ ...seedLeads()[0], id: 'to-be-replaced' })
    await importBackup(b, parseBackup(json))
    expect(await b.leads.count()).toBe(7)
    expect(await b.leads.get('to-be-replaced')).toBeUndefined()
    expect(await b.routineItems.count()).toBe(await a.routineItems.count())
  })
  it('rejects files that are not backups', () => {
    expect(() => parseBackup('{"hello":1}')).toThrow(/não é um backup/)
  })
})
