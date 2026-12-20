import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { PACK_LABEL, WEEK_CHECKS, type Athlete } from '../../db/types'
import { useToday } from '../../app/hooks'
import { ftpGain } from '../../domain/athletes'
import { weekStart } from '../../domain/content'
import { relativeDay } from '../../domain/dates'
import { Empty, PageHeader, SectionTitle } from '../../components/ui'

export const PAYMENT_LABEL: Record<Athlete['paymentStatus'], [string, string]> = {
  em_dia: ['Pago', 'bg-ok/20 text-ok'],
  pendente: ['Pendente', 'bg-warn/15 text-warn'],
  atrasado: ['Atrasado', 'bg-bad/15 text-bad'],
  n_a: ['—', 'bg-panel-2 text-mute'],
}

export function AthletesPage() {
  const today = useToday()
  const week = weekStart(today)
  const athletes = useLiveQuery(() => db.athletes.toArray(), [], [])
  const weeks = useLiveQuery(() => db.athleteWeeks.where('weekStart').equals(week).toArray(), [week], [])
  const active = athletes.filter((a) => a.active)
  const inactive = athletes.filter((a) => !a.active)
  const mrr = active.reduce((s, a) => s + (a.monthly ?? 0), 0)

  const Row = ({ a }: { a: Athlete }) => {
    const gain = ftpGain(a)
    const checks = weeks.find((w) => w.athleteId === a.id)?.checks.length ?? 0
    const [payLabel, payClass] = PAYMENT_LABEL[a.paymentStatus]
    return (
      <Link to={`/atletas/${a.id}`} className="block rounded-2xl border border-line bg-panel p-4 active:bg-panel-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-2xl font-extrabold uppercase leading-none">{a.name}</div>
            <div className="mt-1 truncate text-xs text-mute">
              {[a.pack ? PACK_LABEL[a.pack] : 'Sem pack', a.monthly ? `€${a.monthly}/mês` : null, a.targetRace].filter(Boolean).join(' · ')}
            </div>
          </div>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${payClass}`}>{payLabel}</span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div>
            {gain ? (
              <div className="font-display text-xl font-semibold">
                {a.ftpStart} → {a.ftpNow} W <span className="text-brand-2">+{gain.watts}</span>
              </div>
            ) : (
              <div className="text-sm text-mute">FTP por preencher</div>
            )}
            {a.nextCall && <div className="text-xs text-mute">Call {relativeDay(a.nextCall, today)}</div>}
          </div>
          {a.active && (
            <div className="text-right text-xs text-mute">
              Semana
              <div className="mt-1 flex gap-0.5">
                {WEEK_CHECKS.map((c, i) => (
                  <span key={c} className={`h-2 w-4 rounded-sm ${i < checks ? 'bg-brand' : 'bg-panel-2'}`} />
                ))}
              </div>
            </div>
          )}
        </div>
      </Link>
    )
  }

  return (
    <div>
      <PageHeader
        title="Atletas"
        sub={`${active.length} ativos · €${mrr}/mês registado`}
        right={
          <Link to="/atletas/novo" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 font-semibold">
            + Atleta
          </Link>
        }
      />
      <div className="space-y-2 px-4 pb-8 pt-4">
        {active.length ? active.map((a) => <Row key={a.id} a={a} />) : <Empty>Sem atletas ativos.</Empty>}
        {inactive.length > 0 && (
          <>
            <SectionTitle>Inativos / casos</SectionTitle>
            {inactive.map((a) => (
              <Row key={a.id} a={a} />
            ))}
          </>
        )}
      </div>
    </div>
  )
}
