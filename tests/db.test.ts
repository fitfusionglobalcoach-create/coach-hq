import { CoachDB } from '../src/db/db'
import { runSeeds, seedIfEmpty, seedLeads } from '../src/db/seed'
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

describe('seed upgrade', () => {
  it('adds hooks and guiões to a database seeded in Fase 1', async () => {
    const db = freshDB()
    await seedIfEmpty(db) // what Fase 1 users have
    await db.routineItems.update('r-0930', { kind: undefined })
    await runSeeds(db)
    expect(await db.hooks.count()).toBe(14)
    expect(await db.scripts.count()).toBe(8)
    expect((await db.routineItems.get('r-0930'))?.kind).toBe('record')
    await runSeeds(db) // idempotent
    expect(await db.hooks.count()).toBe(14)
  })
})

describe('generateWeek', () => {
  it('does not duplicate or overwrite existing slots', async () => {
    const { generateWeek } = await import('../src/db/repo')
    const { db } = await import('../src/db/db')
    expect(await generateWeek('2027-01-04')).toBeGreaterThan(0)
    const first = (await db.contentSlots.toArray())[0]
    await db.contentSlots.update(first.id, { title: 'Mine' })
    expect(await generateWeek('2027-01-04')).toBe(0)
    expect((await db.contentSlots.get(first.id))?.title).toBe('Mine')
  })
})

describe('fase 3', () => {
  it('seeds products, races, episode 1 and the fixes list on upgrade', async () => {
    const db = freshDB()
    await runSeeds(db)
    expect(await db.products.count()).toBe(10)
    expect((await db.races.get('r-marmotte'))?.target).toBe(true)
    expect((await db.episodes.get('ep-1'))?.publishDate).toBe('2027-01-01')
    expect(await db.tasks.where('list').equals('fixes').count()).toBe(15)
  })
  it('records monthly subscriptions once per athlete and month', async () => {
    const { recordSubscriptions } = await import('../src/db/repo')
    const { db } = await import('../src/db/db')
    await runSeeds(db)
    await db.athletes.update('a-jacob', { pack: 'coaching', monthly: 89 })
    expect(await recordSubscriptions('2027-01')).toBe(1)
    expect(await recordSubscriptions('2027-01')).toBe(0)
    expect((await db.revenue.get('sub:a-jacob:2027-01'))?.amount).toBe(89)
  })
})
