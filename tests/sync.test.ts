import { CoachDB } from '../src/db/db'
import { runSeeds } from '../src/db/seed'
import type { Backup } from '../src/db/backup'
import { decide, loadStore, resolveConflict, saveStore, syncOnce, trackChanges, type Remote } from '../src/sync/engine'
import { takeSnapshot } from '../src/sync/snapshot'

/** In-memory stand-in for the Supabase row, with the same compare-and-set rule. */
function fakeCloud() {
  let row: { data: Backup; updatedAt: string } | null = null
  let n = 0
  const remote: Remote = {
    async get() {
      return row && { data: structuredClone(row.data), updatedAt: row.updatedAt }
    },
    async put(data, prev) {
      if ((row?.updatedAt ?? null) !== prev) return null
      row = { data: structuredClone(data), updatedAt: `2027-01-01T00:00:0${++n}.000Z` }
      return row.updatedAt
    },
  }
  return { remote, peek: () => row }
}

const tick = () => new Promise((r) => setTimeout(r, 0))
let dbs: CoachDB[] = []
async function device(name: string) {
  const db = new CoachDB(`${name}-${Math.random()}`)
  await runSeeds(db)
  trackChanges(db)
  dbs.push(db)
  return db
}

/** Each test device has its own localStorage store; swap it in before acting. */
const stores = new Map<CoachDB, string>()
async function as<T>(db: CoachDB, fn: () => Promise<T>): Promise<T> {
  localStorage.setItem('hq.sync', stores.get(db) ?? '{}')
  const out = await fn()
  await tick()
  stores.set(db, localStorage.getItem('hq.sync')!)
  return out
}

beforeEach(() => {
  localStorage.clear()
  stores.clear()
})
afterEach(async () => {
  for (const db of dbs) await db.delete()
  dbs = []
})

describe('sync decisions', () => {
  it('follows the four cases', () => {
    expect(decide(null, false, null)).toBe('push')
    expect(decide('a', false, 'a')).toBe('none')
    expect(decide('a', true, 'a')).toBe('push')
    expect(decide('a', false, 'b')).toBe('pull')
    expect(decide('a', true, 'b')).toBe('conflict')
    expect(decide(null, false, 'b')).toBe('pull')
    // Same instant written in two formats is the same version.
    expect(decide('2027-01-01T10:00:00.000Z', false, '2027-01-01T10:00:00+00:00')).toBe('none')
  })
})

describe('sync between two phones', () => {
  it('first device uploads, second device downloads, edits travel both ways', async () => {
    const cloud = fakeCloud()
    const phone = await device('phone')
    const laptop = await device('laptop')

    expect(await as(phone, () => syncOnce(phone, cloud.remote))).toBe('pushed')
    expect(cloud.peek()!.data.tables.leads.length).toBe(7)

    // The laptop has seeds only (no edits), so it takes the cloud copy.
    expect(await as(laptop, () => syncOnce(laptop, cloud.remote))).toBe('pulled')

    // Edit on the phone → dirty → push → laptop pulls it.
    await as(phone, async () => {
      await phone.leads.update((await phone.leads.toArray())[0].id, { name: 'Editado no telemóvel' })
    })
    expect(JSON.parse(stores.get(phone)!).dirtyAt).toBeGreaterThan(0)
    expect(await as(phone, () => syncOnce(phone, cloud.remote))).toBe('pushed')
    expect(await as(laptop, () => syncOnce(laptop, cloud.remote))).toBe('pulled')
    expect((await laptop.leads.toArray()).some((l) => l.name === 'Editado no telemóvel')).toBe(true)

    // Nothing changed anywhere → nothing to do.
    expect(await as(laptop, () => syncOnce(laptop, cloud.remote))).toBe('uptodate')
    // Pulling did not mark the laptop as dirty.
    expect(JSON.parse(stores.get(laptop)!).dirtyAt).toBe(0)
  })

  it('edits on both sides become a conflict the person settles', async () => {
    const cloud = fakeCloud()
    const phone = await device('phone')
    const laptop = await device('laptop')
    await as(phone, () => syncOnce(phone, cloud.remote))
    await as(laptop, () => syncOnce(laptop, cloud.remote))

    await as(phone, async () => void (await phone.tasks.clear()))
    await as(phone, () => syncOnce(phone, cloud.remote))
    await as(laptop, async () => void (await laptop.leads.clear()))

    expect(await as(laptop, () => syncOnce(laptop, cloud.remote))).toBe('conflict')
    expect(await as(laptop, () => resolveConflict(laptop, cloud.remote, 'cloud'))).toBe('pulled')
    expect(await laptop.leads.count()).toBe(7)
    expect(await laptop.tasks.count()).toBe(0)
  })

  it('keeping this device overwrites the cloud', async () => {
    const cloud = fakeCloud()
    const phone = await device('phone')
    const laptop = await device('laptop')
    await as(phone, () => syncOnce(phone, cloud.remote))
    await as(laptop, () => syncOnce(laptop, cloud.remote))
    await as(phone, async () => void (await phone.tasks.clear()))
    await as(phone, () => syncOnce(phone, cloud.remote))
    await as(laptop, async () => void (await laptop.leads.clear()))
    expect(await as(laptop, () => resolveConflict(laptop, cloud.remote, 'device'))).toBe('pushed')
    expect(cloud.peek()!.data.tables.leads.length).toBe(0)
    expect(cloud.peek()!.data.tables.tasks.length).toBeGreaterThan(0)
  })

  it('the backup date stays per device and does not count as an edit', async () => {
    const phone = await device('phone')
    await as(phone, async () => void (await phone.settings.put({ key: 'lastBackup', value: '2026-12-01' })))
    expect(loadStore().dirtyAt).toBe(0)
    const snap = await takeSnapshot(phone)
    expect((snap.tables.settings as { key: string }[]).some((s) => s.key === 'lastBackup')).toBe(false)
    saveStore({})
  })
})
