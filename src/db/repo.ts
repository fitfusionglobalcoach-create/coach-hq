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
