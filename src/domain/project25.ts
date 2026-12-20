import type { ISODate, P25Week, Race } from '../db/types'
import { daysBetween, shortDate } from './dates'
import { weekStart } from './content'

/** Week 1 of Project 25 is the week of the launch (1 Jan 2027). */
export const P25_WEEK1 = weekStart('2027-01-01')

export function p25WeekNumber(week: ISODate): number {
  return Math.floor(daysBetween(P25_WEEK1, week) / 7) + 1
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function raceWhen(r: Race): string {
  if (r.date) return `${shortDate(r.date)} ${r.date.slice(0, 4)}`
  const [y, m] = r.month.split('-')
  return `${MONTHS[Number(m) - 1]} ${y} · data por confirmar`
}

/** Days to go for races with an exact date; month-only races sort by month. */
export function sortRaces(races: Race[]): Race[] {
  return [...races].sort((a, b) => (a.date ?? `${a.month}-99`).localeCompare(b.date ?? `${b.month}-99`))
}

export function nextRace(races: Race[], today: ISODate): Race | undefined {
  return sortRaces(races).find((r) => (r.date ? r.date >= today : `${r.month}-31` >= today))
}

export function countdown(r: Race, today: ISODate): number | undefined {
  return r.date ? daysBetween(today, r.date) : undefined
}

export function wkg(ftp?: number, weight?: number): number | undefined {
  return ftp && weight ? Math.round((ftp / weight) * 100) / 100 : undefined
}

const sign = (n: number, unit: string, digits = 0) => `${n > 0 ? '+' : ''}${n.toFixed(digits)} ${unit}`

/**
 * Text for the weekly "watts & weight" post (in English, like the IG account).
 * Only fields that were logged appear; deltas compare with the previous logged week.
 */
export function weeklyPost(week: P25Week, prev: P25Week | undefined, next: Race | undefined, today: ISODate): string {
  const n = p25WeekNumber(week.weekStart)
  const w = wkg(week.ftp, week.weight)
  const parts: string[] = []
  if (week.ftp) parts.push(`FTP ${week.ftp} W${prev?.ftp ? ` (${sign(week.ftp - prev.ftp, 'W')})` : ''}`)
  if (week.weight) parts.push(`${week.weight} kg${prev?.weight ? ` (${sign(week.weight - prev.weight, 'kg', 1)})` : ''}`)
  if (w) parts.push(`${w.toFixed(2)} W/kg`)
  if (week.hours) parts.push(`${week.hours} h`)
  if (week.km) parts.push(`${week.km} km`)
  const lines = [`Project 25 · Week ${n} — watts & weight`, parts.join(' · ')]
  if (week.notes.trim()) lines.push('', week.notes.trim())
  if (next) {
    const d = countdown(next, today)
    lines.push('', d != null ? `${next.name} in ${d} days.` : `Next: ${next.name}.`)
  }
  lines.push('', 'What should I change next week? 👇')
  return lines.join('\n')
}
