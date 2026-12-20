import type { Episode, P25Week, Product, Race, RevenueEntry, Task, TaskList } from './types'
import { DEFAULT_MONTHLY_GOAL } from '../domain/finance'
import type { Athlete, ContentSlot, FtpTest, Hook, Script, Testimonial, WeekCheck } from './types'
import { buildWeekPlan } from '../domain/content'
/** Write operations shared by screens. Each one also records history where it matters. */
import { db } from './db'
import type { DayLog, ExtraTask, FollowupStep, Lead, LeadEventType, LeadStage } from './types'
import { STAGE_LABEL } from './types'
import { changeStage, completeFollowup } from '../domain/leads'
import { toISODate } from '../domain/dates'

export async function logLeadEvent(leadId: string, type: LeadEventType, text: string) {
  await db.leadEvents.add({ id: crypto.randomUUID(), leadId, at: new Date().toISOString(), type, text })
}

export async function saveLead(lead: Lead, isNew = false) {
  await db.leads.put({ ...lead, updatedAt: new Date().toISOString() })
  if (isNew) await logLeadEvent(lead.id, 'created', 'Lead criado')
}

export async function setLeadStage(lead: Lead, stage: LeadStage) {
  const next = changeStage(lead, stage, toISODate())
  if (next === lead) return
  await db.leads.put(next)
  await logLeadEvent(lead.id, 'stage', `${STAGE_LABEL[lead.stage]} → ${STAGE_LABEL[stage]}`)
}

export async function markFollowupSent(lead: Lead, day: FollowupStep['day']) {
  await db.leads.put(completeFollowup(lead, day))
  await logLeadEvent(lead.id, 'followup', `Follow-up D+${day} enviado`)
}

export async function deleteLead(id: string) {
  await db.transaction('rw', db.leads, db.leadEvents, async () => {
    await db.leads.delete(id)
    await db.leadEvents.where('leadId').equals(id).delete()
  })
}

async function getDay(date: string): Promise<DayLog> {
  return (await db.dayLogs.get(date)) ?? { date, done: [], extras: [] }
}

export async function toggleDone(date: string, itemId: string) {
  await db.transaction('rw', db.dayLogs, async () => {
    const day = await getDay(date)
    const done = day.done.includes(itemId) ? day.done.filter((d) => d !== itemId) : [...day.done, itemId]
    await db.dayLogs.put({ ...day, done })
  })
}

export async function addExtraTask(date: string, task: Omit<ExtraTask, 'id'>) {
  await db.transaction('rw', db.dayLogs, async () => {
    const day = await getDay(date)
    await db.dayLogs.put({ ...day, extras: [...day.extras, { ...task, id: crypto.randomUUID() }] })
  })
}

export async function removeExtraTask(date: string, id: string) {
  await db.transaction('rw', db.dayLogs, async () => {
    const day = await getDay(date)
    await db.dayLogs.put({
      ...day,
      extras: day.extras.filter((e) => e.id !== id),
      done: day.done.filter((d) => d !== `extra:${id}`),
    })
  })
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key)
  return (s?.value as T) ?? fallback
}

export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value })
}

export async function bumpOutreach(date: string, delta: number) {
  await db.transaction('rw', db.dayLogs, async () => {
    const day = await getDay(date)
    await db.dayLogs.put({ ...day, outreachCount: Math.max(0, (day.outreachCount ?? 0) + delta) })
  })
}

/* ───────────── Fase 2 ───────────── */


/** Adds the standard week; slots that already exist (same id) are left untouched. */
export async function generateWeek(start: string): Promise<number> {
  const plan = buildWeekPlan(start)
  return db.transaction('rw', db.contentSlots, async () => {
    const existing = new Set((await db.contentSlots.bulkGet(plan.map((s) => s.id))).filter(Boolean).map((s) => s!.id))
    const fresh = plan.filter((s) => !existing.has(s.id))
    await db.contentSlots.bulkAdd(fresh)
    return fresh.length
  })
}

/** Saving an IG Reel copies title/pillar/hook/status changes to its TikTok repost while that is still untouched. */
export async function saveSlot(slot: ContentSlot) {
  await db.transaction('rw', db.contentSlots, async () => {
    await db.contentSlots.put(slot)
    const reposts = await db.contentSlots.where('date').equals(slot.date).filter((s) => s.repostOf === slot.id).toArray()
    for (const r of reposts) {
      if (r.status === 'publicado') continue
      await db.contentSlots.put({ ...r, title: r.title || slot.title, pillar: slot.pillar, hookId: slot.hookId, scriptId: slot.scriptId })
    }
  })
}

export async function markHookUsed(hook: Hook) {
  await db.hooks.update(hook.id, { uses: hook.uses + 1 })
}

export async function saveHook(hook: Hook) {
  await db.hooks.put(hook)
}

export async function saveScript(script: Script) {
  await db.scripts.put(script)
}

export async function saveAthlete(a: Athlete) {
  await db.athletes.put(a)
}

/** Adding a test also moves the athlete's current FTP (and weight) when it is the latest test. */
export async function addFtpTest(test: Omit<FtpTest, 'id'>) {
  await db.transaction('rw', db.ftpTests, db.athletes, async () => {
    await db.ftpTests.add({ ...test, id: crypto.randomUUID() })
    const latest = await db.ftpTests.where('athleteId').equals(test.athleteId).sortBy('date')
    const last = latest.at(-1)
    const a = await db.athletes.get(test.athleteId)
    if (a && last) {
      await db.athletes.put({
        ...a,
        ftpStart: a.ftpStart ?? latest[0].ftp,
        ftpNow: last.ftp,
        weight: last.weight ?? a.weight,
      })
    }
  })
}

export async function deleteFtpTest(id: string) {
  await db.ftpTests.delete(id)
}

export async function toggleWeekCheck(athleteId: string, weekStart: string, check: WeekCheck) {
  const id = `${athleteId}:${weekStart}`
  await db.transaction('rw', db.athleteWeeks, async () => {
    const w = (await db.athleteWeeks.get(id)) ?? { id, athleteId, weekStart, checks: [] }
    const checks = w.checks.includes(check) ? w.checks.filter((c) => c !== check) : [...w.checks, check]
    await db.athleteWeeks.put({ ...w, checks })
  })
}

export async function saveTestimonial(t: Testimonial) {
  await db.testimonials.put(t)
}

export async function deleteTestimonial(id: string) {
  await db.testimonials.delete(id)
}

export async function setWeekCheck(athleteId: string, weekStart: string, check: WeekCheck, on: boolean) {
  const id = `${athleteId}:${weekStart}`
  await db.transaction('rw', db.athleteWeeks, async () => {
    const w = (await db.athleteWeeks.get(id)) ?? { id, athleteId, weekStart, checks: [] }
    const has = w.checks.includes(check)
    if (has === on) return
    await db.athleteWeeks.put({ ...w, checks: on ? [...w.checks, check] : w.checks.filter((c) => c !== check) })
  })
}

export async function setSlotStatus(slot: ContentSlot, status: ContentSlot['status']) {
  await saveSlot({ ...slot, status })
}

/* ───────────── Fase 3 ───────────── */


export async function saveProduct(p: Product) {
  await db.products.put(p)
}

export async function saveRevenue(e: RevenueEntry) {
  await db.revenue.put(e)
}

export async function deleteRevenue(id: string) {
  await db.revenue.delete(id)
}

/**
 * One entry per active athlete with a monthly value, dated the 1st of the month.
 * Ids are deterministic, so running it twice for the same month adds nothing.
 */
export async function recordSubscriptions(month: string): Promise<number> {
  const athletes = (await db.athletes.toArray()).filter((a) => a.active && a.monthly)
  return db.transaction('rw', db.revenue, async () => {
    let n = 0
    for (const a of athletes) {
      const id = `sub:${a.id}:${month}`
      if (await db.revenue.get(id)) continue
      await db.revenue.add({ id, date: `${month}-01`, productId: a.pack ?? 'coaching', amount: a.monthly!, athleteId: a.id, note: `Mensalidade ${a.name}` })
      n++
    }
    return n
  })
}

export async function getGoal(month: string): Promise<number> {
  return ((await db.settings.get(`goal:${month}`))?.value as number) ?? DEFAULT_MONTHLY_GOAL
}

export async function setGoal(month: string, value: number) {
  await db.settings.put({ key: `goal:${month}`, value })
}

export async function saveRace(r: Race) {
  await db.races.put(r)
}

export async function saveEpisode(e: Episode) {
  await db.episodes.put(e)
}

export async function saveP25Week(w: P25Week) {
  await db.p25Weeks.put(w)
}

export async function toggleTask(t: Task) {
  await db.tasks.put({ ...t, done: !t.done, doneAt: t.done ? undefined : new Date().toISOString() })
}

export async function addTask(list: TaskList, text: string, area: string) {
  const order = await db.tasks.where('list').equals(list).count()
  await db.tasks.add({ id: crypto.randomUUID(), list, text, area, done: false, order: order + 100 })
}

export async function deleteTask(id: string) {
  await db.tasks.delete(id)
}
