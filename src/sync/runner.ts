import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db } from '../db/db'
import { loadStore, onLocalChange, resolveConflict, syncOnce, trackChanges, type Outcome, type Remote } from './engine'
import { getClient, supabaseRemote, syncConfigured } from './supabase'
import { claudeRemote } from './claudeRemote'
import { claudeUse, IS_ARTIFACT, withTimeout } from '../platform/claude'

export interface SyncState {
  /** 'claude': artifact storage, automatic. 'supabase': web, needs login. */
  backend: 'claude' | 'supabase' | null
  ready: boolean
  /** Supabase: signed-in email. Claude: always "connected" once ready. */
  email: string | null
  connected: boolean
  busy: boolean
  conflict: boolean
  error: string | null
  lastSyncAt: string | null
  pending: boolean
}

const backend: SyncState['backend'] = IS_ARTIFACT ? 'claude' : syncConfigured ? 'supabase' : null

let state: SyncState = {
  backend,
  ready: backend === null,
  email: null,
  connected: false,
  busy: false,
  conflict: false,
  error: null,
  lastSyncAt: loadStore().lastSyncAt,
  pending: loadStore().dirtyAt > 0,
}
const subs = new Set<() => void>()
function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch }
  subs.forEach((fn) => fn())
}

let remote: Remote | null = null
let session: Session | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | null = null

async function run(task: (r: Remote) => Promise<Outcome>): Promise<void> {
  if (!remote || !navigator.onLine) return
  if (running) return running
  const r = remote
  set({ busy: true, error: null })
  running = (async () => {
    try {
      const out = await task(r)
      set({ conflict: out === 'conflict' })
    } catch (e) {
      set({ error: (e as Error).message })
    } finally {
      const s = loadStore()
      running = null
      set({ busy: false, lastSyncAt: s.lastSyncAt, pending: s.dirtyAt > 0 })
    }
  })()
  return running
}

export const syncNow = () => run((r) => syncOnce(db, r))
export const keepCopy = (which: 'device' | 'cloud') => run((r) => resolveConflict(db, r, which))

function watchTriggers() {
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
}

async function startClaude(): Promise<void> {
  const use = claudeUse()
  const cdb = use && (await withTimeout(use('db'), 20_000))
  const user = use && (await withTimeout(use('user'), 20_000))
  const id = user && (await user.id())
  if (!cdb || !id) {
    set({ error: 'Armazenamento do Claude indisponível: as alterações desta sessão podem perder-se.' })
    return
  }
  const holder = `${id}-${Math.random().toString(36).slice(2, 10)}`
  remote = claudeRemote(cdb, id, holder)
  set({ connected: true })
  await syncNow()
  // Another device saved: fetch its copy.
  cdb.doc(`data/users/${id}/meta`).onSnapshot(
    (snap) => {
      const v = (snap.data() as { version?: string } | undefined)?.version
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites && v && v !== loadStore().base) void syncNow()
    },
    () => {},
  )
  watchTriggers()
}

async function startSupabase(): Promise<void> {
  watchTriggers()
  const sb = await getClient()
  const use = (s: Session | null) => {
    session = s
    remote = s ? supabaseRemote(sb, s.user.id) : null
    set({ email: s?.user.email ?? null, connected: !!s })
  }
  sb.auth.onAuthStateChange((_e, s) => {
    const changedUser = s?.user.id !== session?.user.id
    use(s)
    if (s && changedUser) void syncNow()
  })
  use((await sb.auth.getSession()).data.session)
  if (session) void syncNow()
}

/** Call once at start-up, after seeding. Resolves after the first sync attempt. */
export async function startSync(): Promise<void> {
  trackChanges(db)
  onLocalChange(() => {
    set({ pending: true })
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 3000)
  })
  if (!backend) return
  try {
    await (backend === 'claude' ? startClaude() : startSupabase())
  } catch (e) {
    set({ error: (e as Error).message })
  } finally {
    set({ ready: true })
  }
}

export async function sendCode(email: string): Promise<void> {
  const sb = await getClient()
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/mais` },
  })
  if (error) throw new Error(error.message)
}

export async function verifyCode(email: string, token: string): Promise<void> {
  const sb = await getClient()
  const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw new Error(error.message)
}

export async function signOut(): Promise<void> {
  const sb = await getClient()
  await sb.auth.signOut()
}

export function useSync(): SyncState {
  return useSyncExternalStore(
    (fn) => {
      subs.add(fn)
      return () => {
        subs.delete(fn)
      }
    },
    () => state,
  )
}
