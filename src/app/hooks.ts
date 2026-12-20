import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { Lang, MessageTemplate } from '../db/types'
import { toISODate } from '../domain/dates'

/** Current time, refreshed every minute so "today" and the "agora" marker stay right. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}

export function useToday(): string {
  return toISODate(useNow())
}

export function useMsgLang(): Lang {
  return useLiveQuery(async () => ((await db.settings.get('msgLang'))?.value as Lang) ?? 'en', [], 'en')
}

export function useTemplates(): MessageTemplate[] {
  return useLiveQuery(() => db.templates.orderBy('order').toArray(), [], [])
}

export function useTemplateMap(): Record<string, MessageTemplate> {
  const list = useTemplates()
  return Object.fromEntries(list.map((t) => [t.key, t]))
}
