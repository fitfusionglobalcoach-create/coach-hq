import type { Athlete, FtpTest } from '../db/types'

export interface FtpPoint {
  label: string
  date?: string
  ftp: number
  weight?: number
}

/**
 * FTP history for the chart: dated tests when there are any, otherwise the
 * start/current values from the athlete's profile.
 */
export function ftpSeries(athlete: Athlete, tests: FtpTest[]): FtpPoint[] {
  const mine = tests.filter((t) => t.athleteId === athlete.id).sort((a, b) => a.date.localeCompare(b.date))
  if (mine.length) return mine.map((t) => ({ label: t.date, date: t.date, ftp: t.ftp, weight: t.weight }))
  const pts: FtpPoint[] = []
  if (athlete.ftpStart) pts.push({ label: 'Início', ftp: athlete.ftpStart })
  if (athlete.ftpNow && athlete.ftpNow !== athlete.ftpStart) pts.push({ label: 'Atual', ftp: athlete.ftpNow })
  return pts
}

export function ftpGain(athlete: Pick<Athlete, 'ftpStart' | 'ftpNow'>): { watts: number; pct: number } | null {
  if (!athlete.ftpStart || !athlete.ftpNow) return null
  const watts = athlete.ftpNow - athlete.ftpStart
  return { watts, pct: Math.round((watts / athlete.ftpStart) * 100) }
}

export function wkg(ftp?: number, weight?: number): string | null {
  if (!ftp || !weight) return null
  return (ftp / weight).toFixed(2)
}

/** Title for a "Resultados de atletas" post, e.g. "Jacob: 220 → 300 W in 3 months. Here's what we changed." */
export function caseStudyTitle(a: Athlete, months = a.ftpMonths): string {
  if (!a.ftpStart || !a.ftpNow) return `${a.name}: here's what we changed.`
  const span = months ? ` in ${months} month${months === 1 ? '' : 's'}` : ''
  return `${a.name}: ${a.ftpStart} → ${a.ftpNow} W${span}. Here's what we changed.`
}

/** Months between the first and last dated FTP test, rounded. */
export function monthsSpan(tests: FtpTest[]): number | undefined {
  if (tests.length < 2) return undefined
  const s = [...tests].sort((a, b) => a.date.localeCompare(b.date))
  const ms = new Date(s.at(-1)!.date).getTime() - new Date(s[0].date).getTime()
  return Math.max(1, Math.round(ms / (30.44 * 86_400_000)))
}
