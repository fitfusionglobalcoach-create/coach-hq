import { Link } from 'react-router'
import type { Lead, LeadStage } from '../../db/types'
import { ORIGIN_LABEL, STAGE_LABEL } from '../../db/types'
import { relativeDay } from '../../domain/dates'

export const STAGE_COLOR: Record<LeadStage, string> = {
  contacto: 'bg-panel-2 text-mute',
  qualificado: 'bg-brand/15 text-brand-2',
  proposta: 'bg-brand/30 text-white',
  a_pensar: 'bg-warn/15 text-warn',
  cliente: 'bg-ok/20 text-ok',
  perdido: 'bg-bad/15 text-bad',
}

export function StageBadge({ stage }: { stage: LeadStage }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STAGE_COLOR[stage]}`}>{STAGE_LABEL[stage]}</span>
}

export function DueLabel({ date, today }: { date?: string; today: string }) {
  if (!date) return null
  const overdue = date < today
  const isToday = date === today
  return (
    <span className={`shrink-0 whitespace-nowrap text-xs font-semibold ${overdue ? 'text-bad' : isToday ? 'text-warn' : 'text-mute'}`}>
      {relativeDay(date, today)}
    </span>
  )
}

export function LeadCard({ lead, today, compact }: { lead: Lead; today: string; compact?: boolean }) {
  return (
    <Link
      to={`/leads/${lead.id}`}
      className="block rounded-2xl border border-line bg-panel p-3.5 active:bg-panel-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-semibold">{lead.name}</div>
          <div className="truncate text-xs text-mute">
            {[lead.handle, ORIGIN_LABEL[lead.origin], lead.targetRace].filter(Boolean).join(' · ')}
          </div>
        </div>
        {!compact && <StageBadge stage={lead.stage} />}
      </div>
      {lead.nextAction && (
        <div className="mt-2 flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0 truncate text-white/85">→ {lead.nextAction}</span>
          <DueLabel date={lead.nextActionDate} today={today} />
        </div>
      )}
    </Link>
  )
}
