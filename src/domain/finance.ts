import type { Athlete, ISODate, Product, RevenueEntry } from '../db/types'
import { monthKey } from './dates'

export const DEFAULT_MONTHLY_GOAL = 10_000

/** Monthly recurring revenue from active athletes. */
export function mrr(athletes: Athlete[]): number {
  return athletes.filter((a) => a.active).reduce((s, a) => s + (a.monthly ?? 0), 0)
}

export function revenueInMonth(entries: RevenueEntry[], month: string): number {
  return entries.filter((e) => monthKey(e.date) === month).reduce((s, e) => s + e.amount, 0)
}

/** Totals per month, newest first. */
export function revenueByMonth(entries: RevenueEntry[]): { month: string; total: number }[] {
  const m = new Map<string, number>()
  for (const e of entries) m.set(monthKey(e.date), (m.get(monthKey(e.date)) ?? 0) + e.amount)
  return [...m.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).map(([month, total]) => ({ month, total }))
}

export interface ProductStats {
  sold: number
  revenue: number
  /** Active subscribers (subscriptions only) */
  active?: number
  spotsLeft?: number
}

/**
 * Sold = revenue entries for the product (one-off) or active athletes on that pack (subscriptions).
 * Spots left are counted against the same number.
 */
export function productStats(p: Product, entries: RevenueEntry[], athletes: Athlete[]): ProductStats {
  const mine = entries.filter((e) => e.productId === p.id)
  const revenue = mine.reduce((s, e) => s + e.amount, 0)
  if (p.kind === 'subscricao') {
    const active = athletes.filter((a) => a.active && a.pack && a.pack === p.pack).length
    return { sold: active, active, revenue, spotsLeft: p.spots != null ? Math.max(0, p.spots - active) : undefined }
  }
  const sold = mine.length
  return { sold, revenue, spotsLeft: p.spots != null ? Math.max(0, p.spots - sold) : undefined }
}

/**
 * Churn for a month: athletes who ended that month ÷ athletes active at the start of it.
 * Athletes without a start date count as active since forever.
 */
export function churn(athletes: Athlete[], month: string): { lost: number; base: number; rate: number } {
  const first = `${month}-01`
  const base = athletes.filter((a) => (!a.startDate || a.startDate < first) && (!a.endDate || a.endDate >= first)).length
  const lost = athletes.filter((a) => a.endDate && monthKey(a.endDate) === month).length
  return { lost, base, rate: base ? lost / base : 0 }
}

export interface FunnelInput {
  profileVisits: number
  linkTapPct: number
  leadPct: number
  closePct: number
  avgPrice: number
}

export interface FunnelResult {
  taps: number
  leads: number
  clients: number
  mrrAdded: number
}

export function funnel(i: FunnelInput): FunnelResult {
  const taps = i.profileVisits * (i.linkTapPct / 100)
  const leads = taps * (i.leadPct / 100)
  const clients = leads * (i.closePct / 100)
  return { taps, leads, clients, mrrAdded: clients * i.avgPrice }
}

/** Profile visits per month needed to win `clients` new clients at the given rates. */
export function visitsNeeded(clients: number, i: Omit<FunnelInput, 'profileVisits' | 'avgPrice'>): number {
  const per = (i.linkTapPct / 100) * (i.leadPct / 100) * (i.closePct / 100)
  return per > 0 ? Math.ceil(clients / per) : Infinity
}

export interface MixLine {
  id: string
  label: string
  qty: number
  price: number
}

export function mixTotal(lines: MixLine[]): number {
  return lines.reduce((s, l) => s + l.qty * l.price, 0)
}

/** Extra units of `price` needed to close the gap between `total` and `goal`. */
export function unitsToGoal(goal: number, total: number, price: number): number {
  return total >= goal || price <= 0 ? 0 : Math.ceil((goal - total) / price)
}

export function euros(n: number): string {
  return `€${Math.round(n).toLocaleString('pt-PT')}`
}

export function isInMonth(date: ISODate, month: string): boolean {
  return monthKey(date) === month
}
