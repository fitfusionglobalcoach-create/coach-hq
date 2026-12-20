import type { FollowupStep, ISODate, Lead, LeadOrigin, LeadStage } from '../db/types'
import { LEAD_ORIGINS } from '../db/types'
import { addDays, monthKey } from './dates'

export const FOLLOWUP_DAYS = [3, 7, 14] as const

/** Template key used for each step of the sequence. */
export const FOLLOWUP_TEMPLATE: Record<FollowupStep['day'], string> = {
  3: 'followup_d3',
  7: 'followup_d7',
  14: 'followup_d14',
}

export const ACTIVE_STAGES: LeadStage[] = ['contacto', 'qualificado', 'proposta', 'a_pensar']

export function isActive(lead: Pick<Lead, 'stage'>): boolean {
  return ACTIVE_STAGES.includes(lead.stage)
}

export function buildSequence(start: ISODate): FollowupStep[] {
  return FOLLOWUP_DAYS.map((day) => ({ day, due: addDays(start, day) }))
}

export function nextOpenStep(lead: Pick<Lead, 'sequence'>): FollowupStep | undefined {
  return lead.sequence.find((s) => !s.doneAt)
}

function applySequenceToNextAction(lead: Lead): Lead {
  const step = nextOpenStep(lead)
  if (!step) {
    return { ...lead, nextAction: 'Sequência terminada: decidir (cliente ou perdido)', nextActionDate: lead.sequence.at(-1)?.due }
  }
  return { ...lead, nextAction: `Follow-up D+${step.day}`, nextActionDate: step.due }
}

/**
 * Move a lead to a new stage. Entering "A pensar" starts the D+3 / D+7 / D+14 sequence;
 * leaving the active pipeline clears the next action.
 */
export function changeStage(lead: Lead, stage: LeadStage, today: ISODate, now = new Date().toISOString()): Lead {
  if (lead.stage === stage) return lead
  let next: Lead = {
    ...lead,
    stage,
    stageHistory: [...lead.stageHistory, { stage, at: now }],
    updatedAt: now,
  }
  if (stage === 'a_pensar') {
    next = applySequenceToNextAction({ ...next, thinkingSince: today, sequence: buildSequence(today) })
  } else if (stage === 'cliente' || stage === 'perdido') {
    next = { ...next, nextAction: '', nextActionDate: undefined }
  }
  return next
}

/** Mark the follow-up step as sent and move the next action to the following step. */
export function completeFollowup(lead: Lead, day: FollowupStep['day'], now = new Date().toISOString()): Lead {
  const sequence = lead.sequence.map((s) => (s.day === day && !s.doneAt ? { ...s, doneAt: now } : s))
  return applySequenceToNextAction({ ...lead, sequence, updatedAt: now })
}

/** Active leads whose next action is due today or overdue, oldest first. */
export function dueLeads(leads: Lead[], today: ISODate): Lead[] {
  return leads
    .filter((l) => isActive(l) && l.nextActionDate && l.nextActionDate <= today)
    .sort((a, b) => (a.nextActionDate! < b.nextActionDate! ? -1 : a.nextActionDate! > b.nextActionDate! ? 1 : 0))
}

/** The follow-up step that is due for a lead, if its next action is a sequence step. */
export function dueStep(lead: Lead, today: ISODate): FollowupStep | undefined {
  if (lead.stage !== 'a_pensar') return undefined
  const step = nextOpenStep(lead)
  return step && step.due <= today ? step : undefined
}

export interface ConversionRow {
  key: string
  total: number
  clients: number
  lost: number
  open: number
  rate: number // clients / (clients + lost + open), 0..1
}

function summarise(key: string, leads: Lead[]): ConversionRow {
  const clients = leads.filter((l) => l.stage === 'cliente').length
  const lost = leads.filter((l) => l.stage === 'perdido').length
  return {
    key,
    total: leads.length,
    clients,
    lost,
    open: leads.length - clients - lost,
    rate: leads.length ? clients / leads.length : 0,
  }
}

export function conversionByOrigin(leads: Lead[]): ConversionRow[] {
  return LEAD_ORIGINS.map((o: LeadOrigin) => summarise(o, leads.filter((l) => l.origin === o))).filter((r) => r.total > 0)
}

/** Grouped by the month the lead first made contact. Newest month first. */
export function conversionByMonth(leads: Lead[]): ConversionRow[] {
  const groups = new Map<string, Lead[]>()
  for (const l of leads) {
    const k = monthKey(l.createdAt)
    groups.set(k, [...(groups.get(k) ?? []), l])
  }
  return [...groups.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).map(([k, ls]) => summarise(k, ls))
}

export function newLead(partial: Partial<Lead> & Pick<Lead, 'name'>, now = new Date().toISOString()): Lead {
  return {
    id: crypto.randomUUID(),
    handle: '',
    origin: 'ig_dm',
    targetRace: '',
    goal2027: '',
    stage: 'contacto',
    nextAction: 'Qualificar: FTP, horas/semana, objetivo 2027',
    notes: '',
    lang: 'en',
    stageHistory: [{ stage: partial.stage ?? 'contacto', at: now }],
    sequence: [],
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}
