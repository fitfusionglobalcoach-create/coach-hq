import type { ISODate } from '../db/types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (not UTC, so late-evening dates don't jump a day). */
export function toISODate(d: Date = new Date()): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseISODate(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso: ISODate, days: number): ISODate {
  const d = parseISODate(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

/** 0 = domingo … 6 = sábado */
export function weekday(iso: ISODate): number {
  return parseISODate(iso).getDay()
}

export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000)
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function weekdayName(iso: ISODate): string {
  return WEEKDAYS[weekday(iso)]
}

/** "20 dez" */
export function shortDate(iso: ISODate): string {
  const d = parseISODate(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "hoje", "amanhã", "ontem", "há 3 dias", "daqui a 5 dias" */
export function relativeDay(iso: ISODate, today: ISODate): string {
  const n = daysBetween(today, iso)
  if (n === 0) return 'hoje'
  if (n === 1) return 'amanhã'
  if (n === -1) return 'ontem'
  return n < 0 ? `há ${-n} dias` : `daqui a ${n} dias`
}

export const WORK_END_HOUR = 21

/** Off time: Saturdays, and from 21:00 on any day. */
export function isOffTime(now: Date = new Date()): boolean {
  return now.getDay() === 6 || now.getHours() >= WORK_END_HOUR
}

/** "Janeiro 2027"-style key YYYY-MM */
export function monthKey(isoOrTimestamp: string): string {
  return isoOrTimestamp.slice(0, 7)
}

export function nowTime(now: Date = new Date()): string {
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`
}
