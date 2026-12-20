import { claudeRemote } from '../src/sync/claudeRemote'
import type { ClaudeDB, DocSnap } from '../src/platform/claude'
import type { Backup } from '../src/db/backup'

/** In-memory stand-in for the artifact store, with leases and the 256 KiB cap. */
function fakeStore() {
  const docs = new Map<string, Record<string, unknown>>()
  const leases = new Map<string, { holder: string; until: number }>()
  const snap = (path: string): DocSnap => ({
    exists: docs.has(path),
    data: () => docs.get(path),
    metadata: { fromCache: false, hasPendingWrites: false },
  })
  const db: ClaudeDB = {
    doc: (path) => ({
      get: async () => snap(path),
      set: async (d) => {
        if (new TextEncoder().encode(JSON.stringify(d)).length > 256 * 1024) throw new Error('invalid_argument: too big')
        docs.set(path, structuredClone(d))
      },
      delete: async () => void docs.delete(path),
      acquire: async ({ holder, ttlMs = 30000 }) => {
        const l = leases.get(path)
        if (l && l.holder !== holder && l.until > Date.now()) return { acquired: false }
        leases.set(path, { holder, until: Date.now() + ttlMs })
        return { acquired: true }
      },
      onSnapshot: () => () => {},
    }),
  }
  return { db, docs, leases }
}

const backup = (n: number): Backup => ({
  format: 'coach-hq-backup',
  version: 1,
  exportedAt: '2027-01-01T00:00:00.000Z',
  // Accented text: several bytes per character.
  tables: { leads: Array.from({ length: n }, (_, i) => ({ id: `l${i}`, notes: 'Conversa ótima, já pagou à Ação '.repeat(8) })) },
})

describe('Claude artifact storage', () => {
  it('saves a large snapshot in pieces under the private user path and reads it back', async () => {
    const { db, docs } = fakeStore()
    const r = claudeRemote(db, 'u1', 'phone')
    expect(await r.get()).toBeNull()
    const big = backup(3000) // ~800 KB of JSON
    const v1 = await r.put(big, null)
    expect(v1).toBeTruthy()
    const paths = [...docs.keys()]
    expect(paths.every((p) => p.startsWith('data/users/u1/'))).toBe(true)
    expect(paths.filter((p) => p.includes('/snap-')).length).toBeGreaterThan(5)
    const back = await r.get()
    expect(back!.updatedAt).toBe(v1)
    expect(back!.data).toEqual(big)
  })

  it('refuses to overwrite a newer copy and cleans up the old pieces', async () => {
    const { db, docs } = fakeStore()
    const r = claudeRemote(db, 'u1', 'phone')
    const v1 = await r.put(backup(10), null)
    const v2 = await r.put(backup(20), v1)
    expect(v2).toBeTruthy()
    expect(await r.put(backup(30), v1)).toBeNull() // stale base
    expect(await r.put(backup(30), null)).toBeNull()
    expect([...docs.keys()].some((p) => p.includes(`snap-${v1}`))).toBe(false)
    expect((await r.get())!.data.tables.leads.length).toBe(20)
  })

  it('does not write while another device holds the lease', async () => {
    const { db } = fakeStore()
    const phone = claudeRemote(db, 'u1', 'phone')
    const laptop = claudeRemote(db, 'u1', 'laptop')
    await db.doc('data/users/u1/meta').acquire({ holder: 'laptop', ttlMs: 60000 })
    expect(await phone.put(backup(1), null)).toBeNull()
    expect(await laptop.put(backup(1), null)).toBeTruthy()
  })
})
