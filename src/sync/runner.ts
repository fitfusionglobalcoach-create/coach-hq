import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db } from '../db/db'
import { loadStore, onLocalChange, resolveConflict, syncOnce, trackChanges, type Outcome } from './engine'
import { getClient, supabaseRemote, syncConfigured } from './supabase'

export interface SyncState {
  configured: boolean
  ready: boolean
  email: string | null
  busy: boolean
  conflict: boolean
  error: string | null
  lastSyncAt: string | null
  pending: boolean
}

let state: SyncState = {
  configured: syncConfigured,
  ready: !syncConfigured,
  email: null,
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

let session: Session | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const remote = async () => supabaseRemote(await getClient(), session!.user.id)

async function run(task: () => Promise<Outcome>) {
  if (!session || state.busy || !navigator.onLine) return
  set({ busy: true, error: null })
  try {
    const out = await task()
    set({ conflict: out === 'conflict' })
  } catch (e) {
    set({ error: (e as Error).message })
  } finally {
    const s = loadStore()
    set({ busy: false, lastSyncAt: s.lastSyncAt, pending: s.dirtyAt > 0 })
  }
}

export const syncNow = async () => run(async () => syncOnce(db, await remote()))
export const keepCopy = async (which: 'device' | 'cloud') => run(async () => resolveConflict(db, await remote(), which))

/** Call once at start-up, after seeding. */
export async function startSync(): Promise<void> {
  trackChanges(db)
  onLocalChange(() => {
    set({ pending: true })
    clearTimeout(timer)
    timer = setTimeout(syncNow, 4000)
  })
  if (!syncConfigured) return
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
  try {
    const sb = await getClient()
    sb.auth.onAuthStateChange((_e, s) => {
      const changedUser = s?.user.id !== session?.user.id
      session = s
      set({ email: s?.user.email ?? null })
      if (s && changedUser) void syncNow()
    })
    session = (await sb.auth.getSession()).data.session
    set({ email: session?.user.email ?? null })
    if (session) void syncNow()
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
      return () => subs.delete(fn)
    },
    () => state,
  )
}
