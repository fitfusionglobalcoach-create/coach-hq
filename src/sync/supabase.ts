import type { SupabaseClient } from '@supabase/supabase-js'
import type { Backup } from '../db/backup'
import type { Remote } from './engine'

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY_ = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Sync is optional: it is off until both variables are set at build time. */
export const syncConfigured = Boolean(URL_ && KEY_)

export const TABLE = 'coach_state'

let client: Promise<SupabaseClient> | null = null

/** The Supabase library is only downloaded when sync is configured. */
export function getClient(): Promise<SupabaseClient> {
  if (!syncConfigured) return Promise.reject(new Error('Sincronização não configurada.'))
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL_!, KEY_!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
  )
  return client
}

export function supabaseRemote(sb: SupabaseClient, userId: string): Remote {
  return {
    async get() {
      const { data, error } = await sb.from(TABLE).select('data, updated_at').eq('user_id', userId).maybeSingle()
      if (error) throw new Error(error.message)
      return data ? { data: data.data as Backup, updatedAt: data.updated_at as string } : null
    },
    async put(snapshot, prev) {
      const now = new Date().toISOString()
      if (prev === null) {
        const { data, error } = await sb
          .from(TABLE)
          .insert({ user_id: userId, data: snapshot, updated_at: now })
          .select('updated_at')
          .single()
        if (error?.code === '23505') return null // another device created it first
        if (error) throw new Error(error.message)
        return data.updated_at as string
      }
      const { data, error } = await sb
        .from(TABLE)
        .update({ data: snapshot, updated_at: now })
        .eq('user_id', userId)
        .eq('updated_at', prev)
        .select('updated_at')
      if (error) throw new Error(error.message)
      return data.length ? (data[0].updated_at as string) : null
    },
  }
}
