import { useEffect, useState } from 'react'
import { askConfirm } from '../../components/dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router'
import { db } from '../../db/db'
import type { RevenueEntry } from '../../db/types'
import { useToday } from '../../app/hooks'
import { monthKey, shortDate } from '../../domain/dates'
import {
  churn,
  DEFAULT_MONTHLY_GOAL,
  euros,
  funnel,
  mixTotal,
  mrr,
  revenueByMonth,
  revenueInMonth,
  unitsToGoal,
  visitsNeeded,
  type FunnelInput,
  type MixLine,
} from '../../domain/finance'
import { deleteRevenue, recordSubscriptions, saveRevenue, setGoal, setSetting } from '../../db/repo'
import { Button, Card, Field, inputClass, PageHeader, SectionTitle, Segmented, Sheet } from '../../components/ui'
import { useToast } from '../../components/toast'

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`
const shiftMonth = (m: string, n: number) => {
  const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function useGoal(month: string): number {
  return useLiveQuery(async () => ((await db.settings.get(`goal:${month}`))?.value as number) ?? DEFAULT_MONTHLY_GOAL, [month], DEFAULT_MONTHLY_GOAL)
}

export function GoalBar({ value, goal, compact }: { value: number; goal: number; compact?: boolean }) {
  const pct = goal ? Math.min(100, (value / goal) * 100) : 0
  return (
    <div>
      <div className={`flex items-baseline justify-between ${compact ? 'text-sm' : ''}`}>
        <span className={compact ? 'font-semibold' : 'font-display text-3xl font-extrabold'}>{euros(value)}</span>
        <span className="text-sm text-mute">
          meta {euros(goal)} · {Math.round(pct)}%
        </span>
      </div>
      <div className={`mt-1.5 overflow-hidden rounded-full bg-panel-2 ${compact ? 'h-1.5' : 'h-2.5'}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function FinancePage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('v') === 'calc' ? 'calc' : 'mes'
  return (
    <div>
      <PageHeader title="Finanças" sub="Receita, MRR, churn e funil" />
      <div className="px-4 pt-3">
        <Segmented
          value={view}
          onChange={(v) => setParams({ v }, { replace: true })}
          options={[
            { value: 'mes', label: 'Mês' },
            { value: 'calc', label: 'Calculadora' },
          ]}
        />
      </div>
      {view === 'mes' ? <Month /> : <Calculator />}
    </div>
  )
}

function Month() {
  const today = useToday()
  const toast = useToast()
  const [month, setMonth] = useState(monthKey(today))
  const goal = useGoal(month)
  const entries = useLiveQuery(() => db.revenue.orderBy('date').reverse().toArray(), [], [])
  const athletes = useLiveQuery(() => db.athletes.toArray(), [], [])
  const products = useLiveQuery(() => db.products.orderBy('order').toArray(), [], [])
  const [adding, setAdding] = useState<RevenueEntry | null>(null)
  const [editGoal, setEditGoal] = useState(false)

  const monthEntries = entries.filter((e) => monthKey(e.date) === month)
  const total = revenueInMonth(entries, month)
  const ch = churn(athletes, month)
  const byProduct = products
    .map((p) => ({ p, total: monthEntries.filter((e) => e.productId === p.id).reduce((s, e) => s + e.amount, 0) }))
    .filter((r) => r.total > 0)
  const history = revenueByMonth(entries).slice(0, 12)
  const maxHist = Math.max(goal, ...history.map((h) => h.total))
  const pName = (id: string) => products.find((p) => p.id === id)?.name ?? id

  return (
    <div className="px-4 pb-10 pt-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" className="!px-3" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}>
          ‹
        </Button>
        <div className="font-display text-xl font-extrabold uppercase">{monthName(month)}</div>
        <Button variant="outline" className="!px-3" aria-label="Mês seguinte" onClick={() => setMonth(shiftMonth(month, 1))}>
          ›
        </Button>
      </div>

      <Card className="mt-3">
        <GoalBar value={total} goal={goal} />
        <button type="button" className="mt-2 min-h-9 text-sm text-brand-2" onClick={() => setEditGoal(true)}>
          Mudar meta do mês
        </button>
      </Card>

      <div className="mt-2 grid grid-cols-3 gap-2">
        {[
          ['MRR', euros(mrr(athletes))],
          ['Atletas', String(athletes.filter((a) => a.active).length)],
          ['Churn', ch.base ? `${Math.round(ch.rate * 100)}%` : '—'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-panel p-3">
            <div className="text-xs uppercase text-mute">{k}</div>
            <div className="font-display text-2xl font-extrabold">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-mute">
        MRR = soma das mensalidades dos atletas ativos. Churn = atletas que saíram este mês ÷ ativos no início ({ch.lost}/{ch.base}).
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          onClick={async () => {
            const n = await recordSubscriptions(month)
            toast(n ? `${n} mensalidades registadas` : 'Nada novo (sem valor/mês ou já registado)')
          }}
        >
          + Mensalidades
        </Button>
        <Button
          variant="primary"
          onClick={() => setAdding({ id: crypto.randomUUID(), date: month === monthKey(today) ? today : `${month}-01`, productId: 'coaching', amount: 89, note: '' })}
        >
          + Receita
        </Button>
      </div>

      {byProduct.length > 0 && (
        <>
          <SectionTitle>Por produto</SectionTitle>
          <Card className="space-y-2 !py-3">
            {byProduct.map(({ p, total: t }) => (
              <div key={p.id} className="flex justify-between text-sm">
                <span>{p.name}</span>
                <span className="font-semibold tabular-nums">{euros(t)}</span>
              </div>
            ))}
          </Card>
        </>
      )}

      <SectionTitle>Entradas ({monthEntries.length})</SectionTitle>
      {monthEntries.length ? (
        <div className="overflow-hidden rounded-2xl border border-line">
          {monthEntries.map((e) => (
            <div key={e.id} className="flex items-center gap-2 border-b border-line bg-panel px-3 py-2 last:border-0">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{e.note || pName(e.productId)}</div>
                <div className="text-xs text-mute">
                  {shortDate(e.date)} · {pName(e.productId)}
                </div>
              </div>
              <span className="font-semibold tabular-nums">{euros(e.amount)}</span>
              <button type="button" aria-label="Apagar entrada" className="min-h-11 min-w-9 text-mute" onClick={async () => (await askConfirm('Apagar entrada?')) && deleteRevenue(e.id)}>
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-mute">Sem receita registada neste mês.</p>
      )}

      {history.length > 0 && (
        <>
          <SectionTitle>Últimos meses</SectionTitle>
          <Card className="space-y-2 !py-3">
            {history.map((h) => (
              <div key={h.month} className="flex items-center gap-3 text-sm">
                <span className="w-16 shrink-0 text-mute">{monthName(h.month).slice(0, 3)} {h.month.slice(2, 4)}</span>
                <div className="h-2 flex-1 rounded-full bg-panel-2">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(h.total / maxHist) * 100}%` }} />
                </div>
                <span className="w-20 shrink-0 text-right font-semibold tabular-nums">{euros(h.total)}</span>
              </div>
            ))}
          </Card>
        </>
      )}

      <Sheet open={!!adding} onClose={() => setAdding(null)} title="Receita">
        {adding && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              await saveRevenue(adding)
              setAdding(null)
              toast('Registado')
            }}
          >
            <Field label="Produto">
              <select
                value={adding.productId}
                onChange={(e) => {
                  const p = products.find((x) => x.id === e.target.value)
                  setAdding({ ...adding, productId: e.target.value, amount: p?.price ?? adding.amount })
                }}
                className={inputClass}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Valor €">
                <input type="number" inputMode="decimal" value={adding.amount} onChange={(e) => setAdding({ ...adding, amount: Number(e.target.value) })} className={inputClass} required />
              </Field>
              <Field label="Data">
                <input type="date" value={adding.date} onChange={(e) => setAdding({ ...adding, date: e.target.value })} className={inputClass} required />
              </Field>
            </div>
            <Field label="Atleta (opcional)">
              <select value={adding.athleteId ?? ''} onChange={(e) => setAdding({ ...adding, athleteId: e.target.value || undefined })} className={inputClass}>
                <option value="">—</option>
                {athletes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nota">
              <input value={adding.note} onChange={(e) => setAdding({ ...adding, note: e.target.value })} className={inputClass} placeholder="Ex.: guided ride 2 pessoas" />
            </Field>
            <Button type="submit" variant="primary" className="w-full">
              Guardar
            </Button>
          </form>
        )}
      </Sheet>

      <GoalSheet open={editGoal} onClose={() => setEditGoal(false)} month={month} goal={goal} />
    </div>
  )
}

function GoalSheet({ open, onClose, month, goal }: { open: boolean; onClose: () => void; month: string; goal: number }) {
  const [v, setV] = useState(String(goal))
  useEffect(() => {
    setV(String(goal))
  }, [goal, open])
  return (
    <Sheet open={open} onClose={onClose} title={`Meta · ${monthName(month)}`}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          await setGoal(month, Number(v))
          onClose()
        }}
      >
        <Field label="Meta (€)">
          <input type="number" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} className={inputClass} />
        </Field>
        <p className="text-xs text-mute">Objetivo a prazo: €10k–30k/mês só com o coaching.</p>
        <Button type="submit" variant="primary" className="w-full">
          Guardar
        </Button>
      </form>
    </Sheet>
  )
}

const DEFAULT_FUNNEL: FunnelInput = { profileVisits: 5003, linkTapPct: 3.1, leadPct: 10, closePct: 80, avgPrice: 95 }

const DEFAULT_MIX: MixLine[] = [
  { id: 'atletas', label: 'Atletas (média)', qty: 60, price: 95 },
  { id: 'planos', label: 'Planos prontos', qty: 30, price: 39 },
  { id: 'marmotte', label: 'Marmotte Ready', qty: 1, price: 990 },
  { id: 'rides', label: 'Guided rides', qty: 15, price: 69 },
]

function Calculator() {
  const saved = useLiveQuery(async () => (await db.settings.get('calculator'))?.value as { funnel: FunnelInput; mix: MixLine[] } | undefined, [])
  const [f, setF] = useState<FunnelInput>(DEFAULT_FUNNEL)
  const [mix, setMix] = useState<MixLine[]>(DEFAULT_MIX)
  const [loaded, setLoaded] = useState(false)
  const goal = useGoal(monthKey(useToday()))

  useEffect(() => {
    if (saved !== undefined && !loaded) {
      if (saved) {
        setF(saved.funnel)
        setMix(saved.mix)
      }
      setLoaded(true)
    }
  }, [saved, loaded])
  useEffect(() => {
    if (loaded) setSetting('calculator', { funnel: f, mix })
  }, [f, mix, loaded])

  const r = funnel(f)
  const total = mixTotal(mix)
  const athletesPrice = mix.find((m) => m.id === 'atletas')?.price ?? 95
  const missing = unitsToGoal(goal, total, athletesPrice)
  const fields: [keyof FunnelInput, string, string][] = [
    ['profileVisits', 'Visitas ao perfil / mês', ''],
    ['linkTapPct', 'Toque no link %', ''],
    ['leadPct', 'Toque → lead %', 'estimativa'],
    ['closePct', 'Fecho %', ''],
    ['avgPrice', 'Preço médio €', ''],
  ]

  return (
    <div className="px-4 pb-10 pt-2">
      <SectionTitle>Funil do Instagram (por mês)</SectionTitle>
      <Card>
        <div className="grid grid-cols-2 gap-3">
          {fields.map(([k, label, hint]) => (
            <Field key={k} label={`${label}${hint ? ` (${hint})` : ''}`}>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                value={f[k]}
                onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-1 text-center">
          {[
            ['Toques', Math.round(r.taps)],
            ['Leads', Math.round(r.leads * 10) / 10],
            ['Clientes', Math.round(r.clients * 10) / 10],
            ['+MRR', euros(r.mrrAdded)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-panel-2 p-2">
              <div className="text-[11px] uppercase text-mute">{k}</div>
              <div className="font-display text-xl font-extrabold">{v}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-mute">
          Valores reais: 5.003 visitas e 3,1% de toques (156) nos últimos 30 dias; fecho de 80%. O % de toque → lead é uma estimativa: ajusta-o quando tiveres dados do formulário.
        </p>
        <p className="mt-2 text-sm">
          Subir os toques para <b>6%</b> daria <b>{Math.round(funnel({ ...f, linkTapPct: 6 }).clients * 10) / 10}</b> clientes/mês. Para 10 clientes novos/mês com as taxas atuais precisas de{' '}
          <b>{visitsNeeded(10, f).toLocaleString('pt-PT')}</b> visitas ao perfil.
        </p>
      </Card>

      <SectionTitle>O que preciso para {euros(goal)}/mês</SectionTitle>
      <Card className="space-y-2">
        {mix.map((m, i) => (
          <div key={m.id} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 text-sm">{m.label}</span>
            <input
              aria-label={`${m.label} quantidade`}
              type="number"
              inputMode="numeric"
              value={m.qty}
              onChange={(e) => setMix(mix.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))}
              className={`${inputClass} !w-16 text-center`}
            />
            <span className="text-mute">×</span>
            <input
              aria-label={`${m.label} preço`}
              type="number"
              inputMode="numeric"
              value={m.price}
              onChange={(e) => setMix(mix.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)))}
              className={`${inputClass} !w-20 text-center`}
            />
            <span className="w-16 text-right text-sm font-semibold tabular-nums">{euros(m.qty * m.price)}</span>
          </div>
        ))}
        <div className="border-t border-line pt-3">
          <GoalBar value={total} goal={goal} />
          <p className={`mt-2 text-sm ${missing ? 'text-warn' : 'text-ok'}`}>
            {missing ? `Faltam ${euros(goal - total)} → mais ${missing} atletas a €${athletesPrice}.` : 'Esta combinação chega à meta ✓'}
          </p>
        </div>
        <Button variant="outline" className="w-full" onClick={() => setMix(DEFAULT_MIX)}>
          Repor exemplo
        </Button>
      </Card>
    </div>
  )
}
