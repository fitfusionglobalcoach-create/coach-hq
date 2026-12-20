import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router'
import { db } from '../../db/db'
import { LEAD_STAGES, ORIGIN_LABEL, STAGE_LABEL, type LeadOrigin, type LeadStage } from '../../db/types'
import { useToday } from '../../app/hooks'
import { conversionByMonth, conversionByOrigin, dueLeads } from '../../domain/leads'
import { Chip, Empty, inputClass, PageHeader, SectionTitle, Segmented } from '../../components/ui'
import { LeadCard, STAGE_COLOR } from './LeadBits'
import { FollowupList } from './FollowupList'

type View = 'hoje' | 'kanban' | 'lista' | 'numeros'

export function LeadsPage() {
  const today = useToday()
  const [params, setParams] = useSearchParams()
  const view = (params.get('v') as View) ?? 'hoje'
  const setView = (v: View) => setParams({ v }, { replace: true })
  const leads = useLiveQuery(() => db.leads.orderBy('createdAt').reverse().toArray(), [], [])
  const dueCount = dueLeads(leads, today).length
  const activeCount = leads.filter((l) => !['cliente', 'perdido'].includes(l.stage)).length

  return (
    <div>
      <PageHeader
        title="Leads"
        sub={`${activeCount} ativos · ${dueCount} para hoje`}
        right={
          <Link to="/leads/novo" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 font-semibold">
            + Lead
          </Link>
        }
      />
      <div className="px-4 pt-3">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'hoje', label: `Hoje${dueCount ? ` (${dueCount})` : ''}` },
            { value: 'kanban', label: 'Kanban' },
            { value: 'lista', label: 'Lista' },
            { value: 'numeros', label: 'Números' },
          ]}
        />
      </div>

      {view === 'hoje' && (
        <div className="px-4 pb-6 pt-4">
          <FollowupList today={today} />
        </div>
      )}
      {view === 'kanban' && <Kanban today={today} />}
      {view === 'lista' && <LeadList today={today} />}
      {view === 'numeros' && <Numbers />}
    </div>
  )
}

function Kanban({ today }: { today: string }) {
  const leads = useLiveQuery(() => db.leads.toArray(), [], [])
  return (
    <div className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-6 pt-4">
      {LEAD_STAGES.map((stage) => {
        const items = leads
          .filter((l) => l.stage === stage)
          .sort((a, b) => (a.nextActionDate ?? '9999').localeCompare(b.nextActionDate ?? '9999'))
        return (
          <section key={stage} className="w-[82vw] max-w-sm shrink-0 snap-start" aria-label={STAGE_LABEL[stage]}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold uppercase">{STAGE_LABEL[stage]}</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STAGE_COLOR[stage]}`}>{items.length}</span>
            </div>
            <div className="space-y-2">
              {items.length ? items.map((l) => <LeadCard key={l.id} lead={l} today={today} compact />) : <Empty>Vazio</Empty>}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function LeadList({ today }: { today: string }) {
  const leads = useLiveQuery(() => db.leads.orderBy('createdAt').reverse().toArray(), [], [])
  const [q, setQ] = useState('')
  const [stage, setStage] = useState<LeadStage | 'todos'>('todos')
  const needle = q.trim().toLowerCase()
  const filtered = leads.filter(
    (l) =>
      (stage === 'todos' || l.stage === stage) &&
      (!needle || [l.name, l.handle, l.targetRace, l.notes].join(' ').toLowerCase().includes(needle)),
  )
  return (
    <div className="pb-6 pt-3">
      <div className="px-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Procurar nome, @, prova…"
          className={inputClass}
          aria-label="Procurar"
        />
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
        <Chip active={stage === 'todos'} onClick={() => setStage('todos')}>
          Todos
        </Chip>
        {LEAD_STAGES.map((s) => (
          <Chip key={s} active={stage === s} onClick={() => setStage(s)}>
            {STAGE_LABEL[s]}
          </Chip>
        ))}
      </div>
      <div className="mt-3 space-y-2 px-4">
        {filtered.length ? filtered.map((l) => <LeadCard key={l.id} lead={l} today={today} />) : <Empty>Nenhum lead.</Empty>}
      </div>
    </div>
  )
}

function pct(n: number) {
  return `${Math.round(n * 100)}%`
}

function Numbers() {
  const leads = useLiveQuery(() => db.leads.toArray(), [], [])
  const byOrigin = conversionByOrigin(leads)
  const byMonth = conversionByMonth(leads)
  const clients = leads.filter((l) => l.stage === 'cliente').length
  const total = leads.length
  const Table = ({ rows, label, head }: { rows: typeof byOrigin; label: (k: string) => string; head: string }) => (
    <div className="overflow-hidden rounded-2xl border border-line">
      <table className="w-full text-sm">
        <thead className="bg-panel-2 text-left text-xs uppercase text-mute">
          <tr>
            <th className="p-3">{head}</th>
            <th className="p-3 text-right">Leads</th>
            <th className="p-3 text-right">Clientes</th>
            <th className="p-3 text-right">Conv.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-line">
              <td className="p-3">{label(r.key)}</td>
              <td className="p-3 text-right tabular-nums">{r.total}</td>
              <td className="p-3 text-right tabular-nums">{r.clients}</td>
              <td className="p-3 text-right font-semibold tabular-nums">{pct(r.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <div className="px-4 pb-6 pt-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          ['Leads', String(total)],
          ['Clientes', String(clients)],
          ['Conversão', total ? pct(clients / total) : '—'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-panel p-3">
            <div className="text-xs uppercase text-mute">{k}</div>
            <div className="font-display text-3xl font-extrabold">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-mute">Conversão = clientes ÷ todos os leads (inclui os ainda em aberto).</p>
      <SectionTitle>Por origem</SectionTitle>
      {byOrigin.length ? <Table head="Origem" rows={byOrigin} label={(k) => ORIGIN_LABEL[k as LeadOrigin]} /> : <Empty>Sem dados.</Empty>}
      <SectionTitle>Por mês</SectionTitle>
      {byMonth.length ? (
        <Table
          head="Mês"
          rows={byMonth}
          label={(k) => {
            const [y, m] = k.split('-')
            return `${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(m) - 1]} ${y}`
          }}
        />
      ) : (
        <Empty>Sem dados.</Empty>
      )}
    </div>
  )
}
