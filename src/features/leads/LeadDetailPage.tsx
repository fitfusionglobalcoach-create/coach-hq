import { useState } from 'react'
import { askConfirm } from '../../components/dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router'
import { db } from '../../db/db'
import { LEAD_STAGES, ORIGIN_LABEL, PACK_LABEL, STAGE_LABEL, type Lead, type LeadStage, type MessageTemplate } from '../../db/types'
import { useTemplateMap, useToday } from '../../app/hooks'
import { FOLLOWUP_TEMPLATE } from '../../domain/leads'
import { varsForLead } from '../../domain/templates'
import { shortDate } from '../../domain/dates'
import { deleteLead, logLeadEvent, markFollowupSent, setLeadStage } from '../../db/repo'
import { instagramLink, waLink } from '../../integrations/whatsapp'
import { Button, Card, Chip, Empty, inputClass, PageHeader, SectionTitle } from '../../components/ui'
import { MessageSheet } from '../../components/MessageSheet'
import { useToast } from '../../components/toast'
import { DueLabel } from './LeadBits'

/** Which ready-made messages make sense at each stage. */
const SUGGESTED: Record<LeadStage, string[]> = {
  contacto: ['outreach_open', 'outreach_like'],
  qualificado: ['proposal', 'price'],
  proposta: ['followup_d3', 'price', 'has_coach'],
  a_pensar: ['followup_d3', 'followup_d7', 'followup_d14', 'has_coach'],
  cliente: [],
  perdido: ['has_coach'],
}

export function LeadDetailPage() {
  const { id = '' } = useParams()
  const lead = useLiveQuery(() => db.leads.get(id), [id])
  if (lead === undefined) return <PageHeader title="Lead" sub="A carregar…" />
  return <LeadDetail lead={lead} />
}

function LeadDetail({ lead }: { lead: Lead }) {
  const today = useToday()
  const navigate = useNavigate()
  const toast = useToast()
  const templates = useTemplateMap()
  const events = useLiveQuery(() => db.leadEvents.where('leadId').equals(lead.id).reverse().sortBy('at'), [lead.id], [])
  const [msg, setMsg] = useState<{ t: MessageTemplate; day?: 3 | 7 | 14 } | null>(null)
  const [note, setNote] = useState('')

  const facts: [string, string | undefined][] = [
    ['Origem', ORIGIN_LABEL[lead.origin]],
    ['Prova-alvo', lead.targetRace],
    ['FTP', lead.ftp ? `${lead.ftp} W` : undefined],
    ['Horas/sem.', lead.hoursPerWeek ? `${lead.hoursPerWeek} h` : undefined],
    ['Objetivo 2027', lead.goal2027],
    ['Pack sugerido', lead.suggestedPack ? PACK_LABEL[lead.suggestedPack] : undefined],
    ['Valor', lead.value ? `€${lead.value}` : undefined],
    ['Idioma', lead.lang === 'pt' ? 'Português' : 'English'],
  ]
  const ig = instagramLink(lead.handle)

  return (
    <div>
      <PageHeader
        title={lead.name}
        sub={
          <span>
            {lead.handle || 'sem @'} · criado {shortDate(lead.createdAt.slice(0, 10))}
          </span>
        }
        right={
          <Link to={`/leads/${lead.id}/editar`} className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 font-semibold">
            Editar
          </Link>
        }
      />
      <div className="px-4 pb-8">
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Fase">
          {LEAD_STAGES.map((s) => (
            <Chip
              key={s}
              active={lead.stage === s}
              onClick={async () => {
                await setLeadStage(lead, s)
                if (s === 'a_pensar' && lead.stage !== s) toast('Sequência D+3/7/14 criada')
              }}
            >
              {STAGE_LABEL[s]}
            </Chip>
          ))}
        </div>

        {lead.nextAction && (
          <Card className="mt-4 border-brand/50">
            <div className="text-xs font-semibold uppercase tracking-wide text-mute">Próxima ação</div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <div className="text-lg font-semibold">{lead.nextAction}</div>
              <DueLabel date={lead.nextActionDate} today={today} />
            </div>
          </Card>
        )}

        {lead.stage === 'a_pensar' && lead.sequence.length > 0 && (
          <>
            <SectionTitle>Sequência de follow-up</SectionTitle>
            <div className="space-y-2">
              {lead.sequence.map((s) => {
                const t = templates[FOLLOWUP_TEMPLATE[s.day]]
                const due = s.due <= today
                return (
                  <div key={s.day} className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold ${
                        s.doneAt ? 'bg-ok/20 text-ok' : due ? 'bg-warn/20 text-warn' : 'bg-panel-2 text-mute'
                      }`}
                    >
                      {s.doneAt ? '✓' : `D${s.day}`}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">Follow-up D+{s.day}</div>
                      <div className="text-xs text-mute">
                        {s.doneAt ? `Enviado ${shortDate(s.doneAt.slice(0, 10))}` : shortDate(s.due)}
                      </div>
                    </div>
                    {!s.doneAt && t && (
                      <Button variant={due ? 'primary' : 'outline'} onClick={() => setMsg({ t, day: s.day })}>
                        Mensagem
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          {ig && (
            <a href={ig} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line font-semibold">
              Instagram ↗
            </a>
          )}
          <a
            href={waLink(`Hey ${lead.name.split(' ')[0]}!`, lead.phone)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line font-semibold"
          >
            WhatsApp ↗
          </a>
        </div>

        {SUGGESTED[lead.stage].length > 0 && (
          <>
            <SectionTitle>Mensagens para esta fase</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              {SUGGESTED[lead.stage].map((k) => {
                const t = templates[k]
                return t ? (
                  <Button key={k} variant="ghost" className="!justify-start text-left !text-sm" onClick={() => setMsg({ t })}>
                    {t.title}
                  </Button>
                ) : null
              })}
            </div>
          </>
        )}

        <SectionTitle>Dados</SectionTitle>
        <Card className="!p-0">
          <dl className="divide-y divide-line">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 px-4 py-2.5 text-sm">
                <dt className="text-mute">{k}</dt>
                <dd className={`text-right ${v ? '' : 'text-mute/50'}`}>{v || '—'}</dd>
              </div>
            ))}
          </dl>
        </Card>
        {lead.notes && <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-panel-2 p-3 text-sm">{lead.notes}</p>}

        <SectionTitle>Histórico</SectionTitle>
        <form
          className="mb-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!note.trim()) return
            await logLeadEvent(lead.id, 'note', note.trim())
            setNote('')
          }}
        >
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota rápida…" className={inputClass} aria-label="Nota" />
          <Button type="submit" variant="primary">
            +
          </Button>
        </form>
        {events.length ? (
          <ol className="space-y-2 border-l border-line pl-4">
            {events.map((e) => (
              <li key={e.id} className="text-sm">
                <div className="text-xs text-mute">
                  {shortDate(e.at.slice(0, 10))} · {e.type === 'message' ? 'mensagem' : e.type === 'note' ? 'nota' : e.type === 'stage' ? 'fase' : e.type === 'followup' ? 'follow-up' : 'criado'}
                </div>
                <div className="line-clamp-3 whitespace-pre-wrap">{e.text}</div>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Sem histórico.</Empty>
        )}

        <Button
          variant="danger"
          className="mt-8 w-full"
          onClick={async () => {
            if (!(await askConfirm(`Apagar ${lead.name}?`))) return
            await deleteLead(lead.id)
            navigate('/leads', { replace: true })
          }}
        >
          Apagar lead
        </Button>
      </div>

      <MessageSheet
        template={msg?.t ?? null}
        lang={lead.lang}
        vars={varsForLead(lead)}
        phone={lead.phone}
        onClose={() => setMsg(null)}
        sentLabel={msg?.day ? `Marcar D+${msg.day} enviado` : 'Registar como enviada'}
        onSent={async (text) => {
          if (msg?.day) await markFollowupSent(lead, msg.day)
          await logLeadEvent(lead.id, 'message', text)
          toast('Registado')
        }}
      />
    </div>
  )
}
