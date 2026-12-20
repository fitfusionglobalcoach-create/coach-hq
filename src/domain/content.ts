import type { ContentSlot, Format, ISODate, Pillar, Platform } from '../db/types'
import { PILLARS, PILLAR_QUOTA } from '../db/types'
import { addDays, daysBetween, weekday } from './dates'

/** Monday of the week that contains `iso`. */
export function weekStart(iso: ISODate): ISODate {
  const wd = weekday(iso)
  return addDays(iso, wd === 0 ? -6 : 1 - wd)
}

export function weekDays(start: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** Project 25 launches on Friday 1 Jan 2027; a YouTube episode every 2 weeks from then. */
export const P25_LAUNCH = '2027-01-01'

export function isEpisodeDay(iso: ISODate): boolean {
  if (iso < P25_LAUNCH) return false
  return daysBetween(P25_LAUNCH, iso) % 14 === 0
}

/** Default pillar for the daily 18h Reel, Monday..Sunday. */
const REEL18_PILLARS: Pillar[] = ['educativo', 'resultados', 'project25', 'educativo', 'resultados', 'pros', 'bastidores']
/** Carrosséis educativos: terça (educativo) e quinta (Project 25). */
const CARROUSEL: Record<number, Pillar> = { 1: 'educativo', 3: 'project25' }
/** Reel 12h three times a week (seg, qua, sex). */
const REEL12_DAYS = [0, 2, 4]

export function slotId(date: ISODate, platform: Platform, format: Format, time: string): string {
  return `${date}_${platform}_${format}_${time.replace(':', '')}`
}

function slot(date: ISODate, time: string, platform: Platform, format: Format, title: string, pillar?: Pillar, extra: Partial<ContentSlot> = {}): ContentSlot {
  return {
    id: slotId(date, platform, format, time),
    date,
    time,
    platform,
    format,
    pillar,
    status: 'ideia',
    title,
    metrics: {},
    notes: '',
    ...extra,
  }
}

/**
 * The standard week from the content plan: IG Reel 18h daily, Reel 12h 3×, 2 carrosséis,
 * TikTok 19h daily (repost of the 18h Reel), YouTube Project 25 every other Friday.
 * Stories (3/dia) and Strava (diário) live in the daily checklist, not as slots.
 */
export function buildWeekPlan(start: ISODate): ContentSlot[] {
  const out: ContentSlot[] = []
  weekDays(start).forEach((date, i) => {
    const reel18 = slot(date, '18:00', 'ig', 'reel', '', REEL18_PILLARS[i])
    if (REEL12_DAYS.includes(i)) out.push(slot(date, '12:00', 'ig', 'reel', ''))
    if (CARROUSEL[i]) out.push(slot(date, '12:00', 'ig', 'carrossel', '', CARROUSEL[i]))
    out.push(reel18)
    out.push(slot(date, '19:00', 'tiktok', 'video', '', reel18.pillar, { repostOf: reel18.id }))
    if (isEpisodeDay(date)) out.push(slot(date, '16:00', 'youtube', 'episodio', 'Project 25 — episódio', 'project25'))
  })
  return out
}

export interface QuotaRow {
  pillar: Pillar
  count: number
  min: number
  max: number
}

/** Pillar counts for one week, on Instagram Reels and carrosséis. */
export function quotaProgress(slots: ContentSlot[]): QuotaRow[] {
  const ig = slots.filter((s) => s.platform === 'ig' && (s.format === 'reel' || s.format === 'carrossel'))
  return PILLARS.map((p) => ({ pillar: p, count: ig.filter((s) => s.pillar === p).length, min: PILLAR_QUOTA[p][0], max: PILLAR_QUOTA[p][1] }))
}

export interface PillarPerformance {
  pillar: Pillar
  posts: number
  avgViews: number
  avgComments: number
  dms: number
}

/** Averages for published slots that have metrics, by pillar, best views first. */
export function pillarPerformance(slots: ContentSlot[]): PillarPerformance[] {
  const done = slots.filter((s) => s.status === 'publicado' && s.pillar && s.metrics.views != null)
  return PILLARS.map((p) => {
    const ps = done.filter((s) => s.pillar === p)
    const sum = (f: (s: ContentSlot) => number | undefined) => ps.reduce((a, s) => a + (f(s) ?? 0), 0)
    return {
      pillar: p,
      posts: ps.length,
      avgViews: ps.length ? Math.round(sum((s) => s.metrics.views) / ps.length) : 0,
      avgComments: ps.length ? Math.round((sum((s) => s.metrics.comments) / ps.length) * 10) / 10 : 0,
      dms: sum((s) => s.metrics.dms),
    }
  })
    .filter((r) => r.posts > 0)
    .sort((a, b) => b.avgViews - a.avgViews)
}

export const CTA_RULE = 'Cada vídeo acaba com uma pergunta ou "comment X and I\'ll send you…"'
