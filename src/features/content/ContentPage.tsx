import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router'
import { db } from '../../db/db'
import {
  FORMAT_LABEL,
  PILLAR_LABEL,
  PILLAR_SHORT,
  PILLARS,
  STATUS_LABEL,
  type ContentSlot,
  type Hook,
  type Pillar,
  type Script,
  type SlotStatus,
} from '../../db/types'
import { useToday } from '../../app/hooks'
import { addDays, shortDate, weekdayName } from '../../domain/dates'
import { buildWeekPlan, CTA_RULE, pillarPerformance, quotaProgress, weekDays, weekStart } from '../../domain/content'
import { generateWeek, markHookUsed, saveHook, saveScript } from '../../db/repo'
import { Button, Card, Chip, Empty, Field, inputClass, PageHeader, SectionTitle, Segmented, Sheet } from '../../components/ui'
import { copyText, useToast } from '../../components/toast'
import { SlotSheet } from './SlotSheet'

type View = 'semana' | 'hooks' | 'guioes' | 'metricas'

export const STATUS_STYLE: Record<SlotStatus, string> = {
  ideia: 'bg-panel-2 text-mute',
  guiao: 'bg-panel-2 text-white',
  gravado: 'bg-brand/15 text-brand-2',
  editado: 'bg-brand/30 text-white',
  agendado: 'bg-warn/15 text-warn',
  publicado: 'bg-ok/20 text-ok',
}

const PLATFORM_DOT: Record<ContentSlot['platform'], string> = { ig: 'IG', tiktok: 'TT', youtube: 'YT', strava: 'ST' }

export function ContentPage() {
  const [params, setParams] = useSearchParams()
  const view = (params.get('v') as View) ?? 'semana'
  return (
    <div>
      <PageHeader title="Conteúdo" sub="Reel 18h · TikTok 19h · carrosséis · Project 25" />
      <div className="px-4 pt-3">
        <Segmented
          value={view}
          onChange={(v) => setParams({ v }, { replace: true })}
          options={[
            { value: 'semana', label: 'Semana' },
            { value: 'hooks', label: 'Hooks' },
            { value: 'guioes', label: 'Guiões' },
            { value: 'metricas', label: 'Métricas' },
          ]}
        />
      </div>
      {view === 'semana' && <Week />}
      {view === 'hooks' && <Hooks />}
      {view === 'guioes' && <Scripts />}
      {view === 'metricas' && <Metrics />}
    </div>
  )
}

export function SlotRow({ slot, onOpen }: { slot: ContentSlot; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-panel p-3 text-left active:bg-panel-2">
      <div className="w-12 shrink-0 text-center">
        <div className="font-display text-lg font-semibold tabular-nums text-brand-2">{slot.time}</div>
        <div className="text-[11px] font-bold text-mute">{PLATFORM_DOT[slot.platform]}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs text-mute">
          <span>{FORMAT_LABEL[slot.format]}</span>
          {slot.pillar && <span>· {PILLAR_SHORT[slot.pillar]}</span>}
          {slot.repostOf && <span>· repost</span>}
        </div>
        <div className={`truncate text-[15px] ${slot.title ? '' : 'text-mute/70'}`}>{slot.title || 'Sem título — tocar para escolher hook'}</div>
        {slot.status === 'publicado' && slot.metrics.views != null && (
          <div className="text-xs text-mute">
            {slot.metrics.views} views · {slot.metrics.comments ?? 0} coment. · {slot.metrics.dms ?? 0} DMs
          </div>
        )}
      </div>
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[slot.status]}`}>{STATUS_LABEL[slot.status]}</span>
    </button>
  )
}

function Week() {
  const today = useToday()
  const [start, setStart] = useState(() => weekStart(today))
  const [day, setDay] = useState(today)
  const [open, setOpen] = useState<ContentSlot | null>(null)
  const toast = useToast()
  const days = weekDays(start)
  const end = days[6]
  const slots = useLiveQuery(() => db.contentSlots.where('date').between(start, end, true, true).sortBy('time'), [start, end], [])
  const planSize = buildWeekPlan(start).length
  const quota = quotaProgress(slots)
  const selected = days.includes(day) ? day : start
  const daySlots = slots.filter((s) => s.date === selected)

  const move = (n: number) => {
    const s = addDays(start, n * 7)
    setStart(s)
    setDay(n === 0 ? today : s)
  }

  return (
    <div className="px-4 pb-8 pt-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" className="!px-3" aria-label="Semana anterior" onClick={() => move(-1)}>
          ‹
        </Button>
        <div className="text-center">
          <div className="font-display text-xl font-extrabold uppercase">
            {shortDate(start)} – {shortDate(end)}
          </div>
          <div className="text-xs text-mute">
            {slots.filter((s) => s.status === 'publicado').length}/{slots.length} publicados
          </div>
        </div>
        <Button variant="outline" className="!px-3" aria-label="Semana seguinte" onClick={() => move(1)}>
          ›
        </Button>
      </div>

      {slots.length < planSize && (
        <Button
          variant="primary"
          className="mt-3 w-full"
          onClick={async () => {
            const n = await generateWeek(start)
            toast(`${n} slots criados`)
          }}
        >
          {slots.length ? 'Completar semana com o plano' : 'Gerar semana (plano padrão)'}
        </Button>
      )}

      <SectionTitle>Quota por pilar (Instagram)</SectionTitle>
      <Card className="space-y-2.5 !py-3">
        {quota.map((q) => {
          const ok = q.count >= q.min && q.count <= q.max
          const over = q.count > q.max
          return (
            <div key={q.pillar} className="flex items-center gap-3 text-sm">
              <span className="w-24 shrink-0 truncate">{PILLAR_SHORT[q.pillar]}</span>
              <div className="flex flex-1 gap-0.5">
                {Array.from({ length: Math.max(q.max, q.count) }, (_, i) => (
                  <span key={i} className={`h-2.5 flex-1 rounded-sm ${i < q.count ? (over && i >= q.max ? 'bg-warn' : 'bg-brand') : 'bg-panel-2'}`} />
                ))}
              </div>
              <span className={`w-16 shrink-0 text-right text-xs font-semibold tabular-nums ${ok ? 'text-ok' : 'text-warn'}`}>
                {q.count}/{q.min === q.max ? q.min : `${q.min}-${q.max}`} {ok ? '✓' : over ? '↑' : '↓'}
              </span>
            </div>
          )
        })}
      </Card>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
        {days.map((d) => {
          const n = slots.filter((s) => s.date === d).length
          const pub = slots.filter((s) => s.date === d && s.status === 'publicado').length
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDay(d)}
              className={`flex min-h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl border ${
                d === selected ? 'border-brand bg-brand text-white' : d === today ? 'border-brand/60 bg-panel' : 'border-line bg-panel'
              }`}
            >
              <span className="text-[11px] uppercase">{weekdayName(d).slice(0, 3)}</span>
              <span className="font-display text-lg font-extrabold leading-none">{Number(d.slice(8))}</span>
              <span className={`text-[10px] ${d === selected ? 'text-white/80' : 'text-mute'}`}>
                {pub}/{n}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-3 space-y-2">
        {daySlots.length ? daySlots.map((s) => <SlotRow key={s.id} slot={s} onOpen={() => setOpen(s)} />) : <Empty>Sem conteúdo neste dia.</Empty>}
      </div>
      <Button
        variant="outline"
        className="mt-3 w-full"
        onClick={() =>
          setOpen({
            id: crypto.randomUUID(),
            date: selected,
            time: '12:00',
            platform: 'ig',
            format: 'reel',
            status: 'ideia',
            title: '',
            metrics: {},
            notes: '',
          })
        }
      >
        + Slot neste dia
      </Button>
      <p className="mt-3 text-xs text-mute">Stories (3/dia) e Strava (diário) estão na checklist de Hoje.</p>
      <SlotSheet slot={open} onClose={() => setOpen(null)} />
    </div>
  )
}

function Hooks() {
  const hooks = useLiveQuery(() => db.hooks.orderBy('order').toArray(), [], [])
  const toast = useToast()
  const [pillar, setPillar] = useState<Pillar | 'todos'>('todos')
  const [text, setText] = useState('')
  const list = hooks.filter((h) => pillar === 'todos' || h.pillar === pillar)
  const copy = async (h: Hook) => {
    if (await copyText(h.text)) {
      await markHookUsed(h)
      toast('Hook copiado')
    }
  }
  return (
    <div className="pb-8 pt-3">
      <div className="mx-4 rounded-2xl border border-brand/40 bg-brand/10 p-3 text-sm">{CTA_RULE}</div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
        <Chip active={pillar === 'todos'} onClick={() => setPillar('todos')}>
          Todos
        </Chip>
        {PILLARS.map((p) => (
          <Chip key={p} active={pillar === p} onClick={() => setPillar(p)}>
            {PILLAR_SHORT[p]}
          </Chip>
        ))}
      </div>
      <div className="mt-3 space-y-2 px-4">
        {list.map((h) => (
          <button
            key={h.id}
            type="button"
            onClick={() => copy(h)}
            className="flex w-full items-center gap-3 rounded-2xl border border-line bg-panel p-3.5 text-left active:bg-panel-2"
          >
            <span className="flex-1 text-[15px] font-semibold leading-snug">{h.text}</span>
            <span className="shrink-0 text-right text-xs text-mute">
              {h.pillar ? PILLAR_SHORT[h.pillar] : ''}
              <br />
              {h.uses}× usado
            </span>
          </button>
        ))}
        <form
          className="flex gap-2 pt-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!text.trim()) return
            await saveHook({ id: crypto.randomUUID(), text: text.trim(), pillar: pillar === 'todos' ? undefined : pillar, uses: 0, order: hooks.length })
            setText('')
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Novo hook (EN)…" className={inputClass} aria-label="Novo hook" />
          <Button type="submit" variant="primary">
            +
          </Button>
        </form>
      </div>
    </div>
  )
}

function Scripts() {
  const scripts = useLiveQuery(() => db.scripts.orderBy('order').toArray(), [], [])
  const [open, setOpen] = useState<Script | null>(null)
  const [editing, setEditing] = useState<Script | null>(null)
  return (
    <div className="space-y-2 px-4 pb-8 pt-4">
      <div className="rounded-2xl border border-warn/40 bg-warn/10 p-3 text-sm text-warn">🎙 Usar microfone de lapela em todos os vídeos a falar.</div>
      {scripts.map((s) => (
        <Card key={s.id} onClick={() => setOpen(s)}>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold">{s.title}</h3>
            {s.pillar && <span className="shrink-0 text-xs text-mute">{PILLAR_SHORT[s.pillar]}</span>}
          </div>
          <div className="mt-1 text-sm text-mute">{s.platform}</div>
          <div className="mt-2 truncate text-sm text-white/85">“{s.onScreen}”</div>
        </Card>
      ))}
      <Button
        variant="outline"
        className="w-full"
        onClick={() => setEditing({ id: crypto.randomUUID(), title: '', platform: 'IG Reel + TikTok', onScreen: '', shots: [], cta: '', order: scripts.length })}
      >
        + Guião
      </Button>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ''}>
        {open && (
          <div className="space-y-4">
            <div className="text-sm text-mute">
              {open.platform}
              {open.pillar && ` · ${PILLAR_LABEL[open.pillar]}`}
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-mute">Texto no ecrã</div>
              <div className="mt-1 rounded-xl bg-ink p-3 font-display text-xl font-extrabold uppercase">{open.onScreen}</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-mute">Plano a plano</div>
              <ol className="mt-1 space-y-2">
                {open.shots.map((x, i) => (
                  <li key={i} className="flex gap-3 rounded-xl bg-panel-2 p-3 text-sm">
                    <span className="font-display text-lg font-extrabold text-brand-2">{i + 1}</span>
                    <span>{x}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl border border-brand/40 p-3 text-sm">
              <span className="text-xs font-semibold uppercase text-mute">CTA</span>
              <div>{open.cta}</div>
            </div>
            {open.note && <p className="text-sm text-warn">{open.note}</p>}
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setEditing(open)
                setOpen(null)
              }}
            >
              Editar
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Guião">
        {editing && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!editing.title.trim()) return
              await saveScript({ ...editing, shots: editing.shots.map((x) => x.trim()).filter(Boolean) })
              setEditing(null)
            }}
          >
            <Field label="Título">
              <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputClass} required />
            </Field>
            <Field label="Plataforma">
              <input value={editing.platform} onChange={(e) => setEditing({ ...editing, platform: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Texto no ecrã">
              <input value={editing.onScreen} onChange={(e) => setEditing({ ...editing, onScreen: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Planos (um por linha)">
              <textarea
                value={editing.shots.join('\n')}
                onChange={(e) => setEditing({ ...editing, shots: e.target.value.split('\n') })}
                rows={6}
                className={`${inputClass} py-2`}
              />
            </Field>
            <Field label="CTA">
              <input value={editing.cta} onChange={(e) => setEditing({ ...editing, cta: e.target.value })} className={inputClass} />
            </Field>
            <Button type="submit" variant="primary" className="w-full">
              Guardar
            </Button>
          </form>
        )}
      </Sheet>
    </div>
  )
}

function Metrics() {
  const published = useLiveQuery(() => db.contentSlots.where('status').equals('publicado').toArray(), [], [])
  const [open, setOpen] = useState<ContentSlot | null>(null)
  const rows = pillarPerformance(published)
  const top = [...published].filter((s) => s.metrics.views != null).sort((a, b) => (b.metrics.views ?? 0) - (a.metrics.views ?? 0)).slice(0, 10)
  const missing = published.filter((s) => s.metrics.views == null)
  return (
    <div className="px-4 pb-8 pt-2">
      <SectionTitle>Por pilar (média)</SectionTitle>
      {rows.length ? (
        <div className="overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-panel-2 text-left text-xs uppercase text-mute">
              <tr>
                <th className="p-3">Pilar</th>
                <th className="p-3 text-right">Posts</th>
                <th className="p-3 text-right">Views</th>
                <th className="p-3 text-right">Coment.</th>
                <th className="p-3 text-right">DMs</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.pillar} className="border-t border-line">
                  <td className="p-3">{PILLAR_SHORT[r.pillar]}</td>
                  <td className="p-3 text-right tabular-nums">{r.posts}</td>
                  <td className="p-3 text-right font-semibold tabular-nums">{r.avgViews.toLocaleString('pt-PT')}</td>
                  <td className="p-3 text-right tabular-nums">{r.avgComments}</td>
                  <td className="p-3 text-right tabular-nums">{r.dms}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>Marca publicações como "Publicado" e regista as views para ver o que funciona.</Empty>
      )}
      {missing.length > 0 && (
        <>
          <SectionTitle>Falta registar métricas ({missing.length})</SectionTitle>
          <div className="space-y-2">
            {missing.slice(0, 10).map((s) => (
              <SlotRow key={s.id} slot={s} onOpen={() => setOpen(s)} />
            ))}
          </div>
        </>
      )}
      {top.length > 0 && (
        <>
          <SectionTitle>Top 10 por views</SectionTitle>
          <div className="space-y-2">
            {top.map((s) => (
              <SlotRow key={s.id} slot={s} onOpen={() => setOpen(s)} />
            ))}
          </div>
        </>
      )}
      <SlotSheet slot={open} onClose={() => setOpen(null)} />
    </div>
  )
}
