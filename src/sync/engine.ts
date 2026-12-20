/**
 * Snapshot sync between this device (IndexedDB) and one row in Supabase.
 *
 * Single user, few devices: the whole data set travels as one JSON snapshot.
 * Each device remembers the remote version it last saw ("base") and whether it
 * changed anything since ("dirty"). From those two facts:
 *   remote == base, clean  → nothing to do
 *   remote == base, dirty  → push
 *   remote != base, clean  → pull
 *   remote != base, dirty  → conflict: the person chooses which copy wins
 * Pushes only succeed if the remote is still at "base", so two phones can never
 * silently overwrite each other.
 */
import type { CoachDB } from '../db/db'
import { BACKUP_TABLES } from '../db/db'
import type { Backup } from '../db/backup'
import { applySnapshot, LOCAL_SETTINGS, takeSnapshot } from './snapshot'

export interface RemoteRow {
  data: Backup
  updatedAt: string
}

export interface Remote {
  get(): Promise<RemoteRow | null>
  /** Write if the remote is still at `prev` (null = no row yet). Returns the new version, or null if someone else wrote first. */
  put(data: Backup, prev: string | null): Promise<string | null>
}

export interface SyncStore {
  base: string | null
  dirtyAt: number
  lastSyncAt: string | null
}

export type Action = 'none' | 'push' | 'pull' | 'conflict'
export type Outcome = 'uptodate' | 'pushed' | 'pulled' | 'conflict'

const same = (a: string | null, b: string | null) =>
  a === b || (a !== null && b !== null && Date.parse(a) === Date.parse(b))

export function decide(base: string | null, dirty: boolean, remote: string | null): Action {
  if (remote === null) return 'push'
  if (same(base, remote)) return dirty ? 'push' : 'none'
  return dirty ? 'conflict' : 'pull'
}

// ---- local state (per device, in localStorage) ----

const KEY = 'hq.sync'
// Fallback when localStorage is refused (some embedded frames).
let memory: SyncStore = { base: null, dirtyAt: 0, lastSyncAt: null }

export function loadStore(): SyncStore {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return { ...memory }
    const s = JSON.parse(raw) as Partial<SyncStore> | null
    return { base: s?.base ?? null, dirtyAt: s?.dirtyAt ?? 0, lastSyncAt: s?.lastSyncAt ?? null }
  } catch {
    return { ...memory }
  }
}

export function saveStore(patch: Partial<SyncStore>): SyncStore {
  const next = { ...loadStore(), ...patch }
  memory = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* memory only */
  }
  return next
}

// ---- change tracking ----

let applying = 0
const listeners = new Set<() => void>()
export const onLocalChange = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function markDirty() {
  if (applying) return
  saveStore({ dirtyAt: Date.now() })
  // Notify after the current transaction has had a chance to commit.
  setTimeout(() => listeners.forEach((fn) => fn()), 0)
}

/** Start counting local edits as "dirty". Call after seeding. */
export function trackChanges(db: CoachDB): void {
  for (const name of BACKUP_TABLES) {
    const t = db.table(name)
    const skip = (key: unknown) => name === 'settings' && LOCAL_SETTINGS.has(key as string)
    t.hook('creating', (key, obj) => {
      if (!skip(key ?? (obj as { key?: string }).key)) markDirty()
    })
    t.hook('updating', (_m, key) => {
      if (!skip(key)) markDirty()
    })
    t.hook('deleting', (key) => {
      if (!skip(key)) markDirty()
    })
  }
}

async function pull(db: CoachDB, row: RemoteRow) {
  applying++
  try {
    await applySnapshot(db, row.data)
  } finally {
    applying--
  }
  saveStore({ base: row.updatedAt, dirtyAt: 0, lastSyncAt: new Date().toISOString() })
}

async function push(db: CoachDB, remote: Remote, prev: string | null): Promise<boolean> {
  const startedDirtyAt = loadStore().dirtyAt
  const version = await remote.put(await takeSnapshot(db), prev)
  if (!version) return false
  // Edits made while uploading stay dirty for the next round.
  const stillDirty = loadStore().dirtyAt !== startedDirtyAt
  saveStore({ base: version, dirtyAt: stillDirty ? Date.now() : 0, lastSyncAt: new Date().toISOString() })
  return true
}

/** One sync round. Retries once if another device wrote in between. */
export async function syncOnce(db: CoachDB, remote: Remote): Promise<Outcome> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const row = await remote.get()
    const store = loadStore()
    const action = decide(store.base, store.dirtyAt > 0, row?.updatedAt ?? null)
    if (action === 'none') {
      saveStore({ lastSyncAt: new Date().toISOString() })
      return 'uptodate'
    }
    if (action === 'conflict') return 'conflict'
    if (action === 'pull') {
      await pull(db, row!)
      return 'pulled'
    }
    if (await push(db, remote, row?.updatedAt ?? null)) return 'pushed'
  }
  return 'conflict'
}

/** Settle a conflict: keep this device's copy, or take the cloud's. */
export async function resolveConflict(db: CoachDB, remote: Remote, keep: 'device' | 'cloud'): Promise<Outcome> {
  const row = await remote.get()
  if (keep === 'cloud') {
    if (!row) return syncOnce(db, remote)
    await pull(db, row)
    return 'pulled'
  }
  saveStore({ dirtyAt: Date.now() })
  return (await push(db, remote, row?.updatedAt ?? null)) ? 'pushed' : 'conflict'
}
