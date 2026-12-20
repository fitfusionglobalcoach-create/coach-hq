import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { FORMAT_LABEL, STATUS_LABEL, type ContentSlot, type RoutineItem, type WeekCheck } from '../../db/types'
import { useNow, useTemplateMap } from '../../app/hooks'
import { daysBetween, isOffTime, nowTime, parseISODate, shortDate, toISODate, weekday, weekdayName } from '../../domain/dates'
import { dueLeads } from '../../domain/leads'
import { addExtraTask, bumpOutreach, removeExtraTask, setSlotStatus, setWeekCheck, toggleDone } from '../../db/repo'
import { weekStart } from '../../domain/content'
import { monthKey } from '../../domain/dates'
import { revenueInMonth } from '../../domain/finance'
import { GoalBar, useGoal } from '../finance/FinancePage'
import { Button, Check, Field, inputClass, PageHeader, Sheet } from '../../components/ui'
import { MessageSheet } from '../../components/MessageSheet'
import { FollowupList } from '../leads/FollowupList'

interface Row {
  id: string
  time: string
  text: string
  hint?: string
  kind?: RoutineItem['kind']
  extra?: boolean
}

export function TodayPage() {
  const now = useNow()
  const [date, setDate] = useState<string | null>(null)
  const today = toISODate(now)
  const day = date ?? today
  const wd = weekday(day)

  const routine = useLiveQuery(() => db.routineItems.toArray(), [], [])
  const log = useLiveQuery(() => db.dayLogs.get(day), [day])
  const athletes = useLiveQuery(() => db.athletes.filter((a) => a.active).toArray(), [], [])
  const leads = useLiveQuery(() => db.leads.toArray(), [], [])
  const lastBackup = useLiveQuery(async () => (await db.settings.get('lastBackup'))?.value as string | undefined, [])
  const templates = useTemplateMap()
  const slots = useLiveQuery(() => db.contentSlots.where('date').equals(day).sortBy('time'), [day], [])
  const scripts = useLiveQuery(() => db.scripts.toArray(), [], [])
  const month = monthKey(today)
  const goal = useGoal(month)
  const monthRevenue = useLiveQuery(async () => revenueInMonth(await db.revenue.where('date').startsWith(month).toArray(), month), [month], 0)
  const [adding, setAdding] = useState(false)
  const [outreachOpen, setOutreachOpen] = useState(false)

  const done = new Set(log?.done ?? [])
  const rows: Row[] = [
    ...routine.filter((r) => r.days.includes(wd)),
    ...(log?.extras ?? []).map((e) => ({ id: `extra:${e.id}`, time: e.time, text: e.text, extra: true })),
  ].sort((a, b) => a.time.localeCompare(b.time))

  const checkable = rows.filter((r) => r.text !== 'Fim do dia')
  const doneCount = checkable.filter((r) => done.has(r.id)).length
  const isToday = day === today
  const current = isToday ? nowTime(now) : ''
  // "agora": the first unchecked row from the block that has already started.
  const startedIdx = Math.max(0, checkable.findLastIndex((r) => r.time <= current))
  const nextRow = isToday && !isOffTime(now) ? checkable.slice(startedIdx).find((r) => !done.has(r.id)) ?? null : null
  const followupsDue = dueLeads(leads, today).length
  const backupAge = lastBackup ? daysBetween(toISODate(new Date(lastBackup)), today) : null
  const off = isToday && isOffTime(now)

  const shift = (n: number) => {
    const d = parseISODate(day)
    d.setDate(d.getDate() + n)
    const iso = toISODate(d)
    setDate(iso === today ? null : iso)
  }

  return (
    <div>
      <PageHeader
        title={isToday ? 'Hoje' : weekdayName(day)}
        sub={
          <span>
            {weekdayName(day)}, {shortDate(day)} · <span className="text-white">{doneCount}/{checkable.length}</span> feito
          </span>
        }
        right={
          <div className="flex gap-1">
            <Button variant="outline" className="!px-3" aria-label="Dia anterior" onClick={() => shift(-1)}>
              ‹
            </Button>
            {!isToday && (
              <Button variant="outline" className="!px-3" onClick={() => setDate(null)}>
                Hoje
              </Button>
            )}
            <Button variant="outline" className="!px-3" aria-label="Dia seguinte" onClick={() => shift(1)}>
              ›
            </Button>
          </div>
        }
      />

      <div className="px-4 pb-6">
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel-2">
          <div className="h-full bg-brand transition-all" style={{ width: `${checkable.length ? (doneCount / checkable.length) * 100 : 0}%` }} />
        </div>

        {isToday && (
          <Link to="/financas" className="mt-3 block rounded-2xl border border-line bg-panel px-3 py-2.5" aria-label="Meta do mês">
            <GoalBar value={monthRevenue} goal={goal} compact />
          </Link>
        )}

        {off && (
          <div className="mt-4 rounded-2xl border border-brand/40 bg-brand/10 p-4">
            <div className="font-display text-xl font-extrabold uppercase">{wd === 6 ? 'Sábado = descanso' : 'Depois das 21h = descanso'}</div>
            <p className="mt-1 text-sm text-white/80">Fora de horas. O que faltar, agenda para amanhã.</p>
          </div>
        )}

        {isToday && (backupAge === null || backupAge >= 7) && (
          <Link to="/mais" className="mt-3 block rounded-2xl border border-warn/40 bg-warn/10 p-3 text-sm text-warn">
            {backupAge === null ? 'Ainda não fizeste backup.' : `Último backup há ${backupAge} dias.`} Tocar para exportar →
          </Link>
        )}

        {rows.length === 0 && (
          <div className="mt-6 rounded-2xl border border-line bg-panel p-6 text-center">
            <div className="font-display text-2xl font-extrabold uppercase">Dia livre</div>
            <p className="mt-1 text-sm text-mute">Sem rotina neste dia. Agenda o conteúdo antes.</p>
          </div>
        )}

        <ol className="mt-4 space-y-2">
          {rows.map((r) => {
            const isDone = done.has(r.id)
            const isEnd = r.text === 'Fim do dia'
            const isNext = nextRow?.id === r.id
            return (
              <li
                key={r.id}
                className={`rounded-2xl border bg-panel ${isNext ? 'border-brand' : 'border-line'} ${isDone ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center gap-1 py-1 pl-1 pr-3">
                  {isEnd ? (
                    <span className="flex min-h-11 min-w-11 items-center justify-center text-lg">🏁</span>
                  ) : (
                    <Check checked={isDone} onChange={() => toggleDone(day, r.id)} label={r.text} />
                  )}
                  <div className="min-w-0 flex-1 py-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-lg font-semibold tabular-nums text-brand-2">{r.time}</span>
                      {isNext && <span className="text-[11px] font-bold uppercase tracking-wider text-brand-2">agora</span>}
                    </div>
                    <div className={`text-[15px] leading-snug ${isDone ? 'line-through' : ''}`}>{r.text}</div>
                    {r.hint && <div className="mt-0.5 text-xs text-mute">{r.hint}</div>}
                  </div>
                  {r.extra && (
                    <button
                      type="button"
                      aria-label="Remover tarefa"
                      className="min-h-11 min-w-11 text-mute"
                      onClick={() => removeExtraTask(day, r.id.slice(6))}
                    >
                      ×
                    </button>
                  )}
                </div>

                {r.kind === 'athletes' && !isDone && (
                  <div className="border-t border-line px-3 py-2">
                    {athletes.length === 0 && <p className="py-2 text-sm text-mute">Sem atletas ativos.</p>}
                    {athletes.map((a) => {
                      const id = `${r.id}:${a.id}`
                      return (
                        <div key={a.id} className="flex items-center gap-1">
                          <Check
                            checked={done.has(id)}
                            onChange={async () => {
                              await toggleDone(day, id)
                              const check: WeekCheck = wd === 0 ? 'analise' : 'rever'
                              await setWeekCheck(a.id, weekStart(day), check, !done.has(id))
                            }}
                            label={a.name}
                          />
                          <Link to={`/atletas/${a.id}`} className={done.has(id) ? 'text-mute line-through' : ''}>
                            {a.name}
                          </Link>
                          {a.trainingPeaksUrl && (
                            <a href={a.trainingPeaksUrl} target="_blank" rel="noreferrer" className="ml-auto text-sm text-brand-2">
                              TrainingPeaks ↗
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {r.kind === 'record' && !isDone && (
                  <div className="space-y-1.5 border-t border-line px-3 py-2">
                    {slots.filter((s) => s.platform !== 'tiktok' && (s.status === 'ideia' || s.status === 'guiao')).slice(0, 3).map((s) => (
                      <SlotLine key={s.id} slot={s} extra={scripts.find((x) => x.id === s.scriptId)?.title} />
                    ))}
                    <Link to="/conteudo?v=guioes" className="flex min-h-11 items-center text-sm font-semibold text-brand-2">
                      Ver guiões →
                    </Link>
                  </div>
                )}

                {r.kind === 'publish' && !isDone && (
                  <div className="space-y-1.5 border-t border-line px-3 py-2">
                    {slots.length === 0 && (
                      <Link to="/conteudo" className="flex min-h-11 items-center text-sm font-semibold text-brand-2">
                        Sem slots hoje — gerar a semana em Conteúdo →
                      </Link>
                    )}
                    {slots
                      .filter((s) => s.time >= '12:00')
                      .map((s) => (
                        <div key={s.id} className="flex items-center gap-2">
                          <SlotLine slot={s} />
                          {s.status !== 'publicado' && (
                            <Button
                              variant={s.status === 'agendado' ? 'primary' : 'outline'}
                              className="!min-h-9 shrink-0 !px-3 !text-sm"
                              onClick={() => setSlotStatus(s, s.status === 'agendado' ? 'publicado' : 'agendado')}
                            >
                              {s.status === 'agendado' ? 'Publicado' : 'Agendar'}
                            </Button>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                {r.kind === 'outreach' && !isDone && (
                  <div className="flex items-center gap-2 border-t border-line px-3 py-2">
                    <Button aria-label="Menos uma DM" className="!px-0 w-11" onClick={() => bumpOutreach(day, -1)}>
                      −
                    </Button>
                    <div className="flex-1 text-center">
                      <span className="font-display text-2xl font-extrabold tabular-nums">{log?.outreachCount ?? 0}</span>
                      <span className="text-mute">/10 DMs</span>
                    </div>
                    <Button aria-label="Mais uma DM" variant="primary" className="!px-0 w-11" onClick={() => bumpOutreach(day, 1)}>
                      +
                    </Button>
                    <Button variant="outline" onClick={() => setOutreachOpen(true)}>
                      Abertura
                    </Button>
                  </div>
                )}

                {r.kind === 'followups' && !isDone && (
                  <div className="border-t border-line p-3">
                    {isToday ? <FollowupList today={today} /> : <p className="text-sm text-mute">Abre no próprio dia.</p>}
                  </div>
                )}
              </li>
            )
          })}
        </ol>

        <Button variant="outline" className="mt-4 w-full" onClick={() => setAdding(true)}>
          + Tarefa neste dia
        </Button>

        {followupsDue > 0 && !rows.some((r) => r.kind === 'followups') && (
          <Link to="/leads" className="mt-3 block text-center text-sm text-brand-2">
            {followupsDue} follow-up(s) pendentes → Leads
          </Link>
        )}
      </div>

      <AddTaskSheet
        open={adding}
        onClose={() => setAdding(false)}
        onSave={(time, text) => addExtraTask(day, { time, text })}
      />
      <MessageSheet template={outreachOpen ? templates.outreach_open ?? null : null} lang="en" onClose={() => setOutreachOpen(false)} />
    </div>
  )
}

function SlotLine({ slot, extra }: { slot: ContentSlot; extra?: string }) {
  return (
    <Link to="/conteudo" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm">
      <span className="w-11 shrink-0 font-semibold tabular-nums text-mute">{slot.time}</span>
      <span className="min-w-0 flex-1 truncate">
        {FORMAT_LABEL[slot.format]} {slot.platform === 'tiktok' ? 'TikTok' : slot.platform === 'youtube' ? 'YouTube' : ''} · {slot.title || <em className="text-mute">sem título</em>}
        {extra && <span className="text-mute"> · {extra}</span>}
      </span>
      <span className="shrink-0 text-xs text-mute">{STATUS_LABEL[slot.status]}</span>
    </Link>
  )
}

function AddTaskSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (time: string, text: string) => void }) {
  const [time, setTime] = useState('10:00')
  const [text, setText] = useState('')
  return (
    <Sheet open={open} onClose={onClose} title="Nova tarefa">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          onSave(time, text.trim())
          setText('')
          onClose()
        }}
      >
        <Field label="Hora">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} max="21:00" />
        </Field>
        <Field label="Tarefa">
          <input value={text} onChange={(e) => setText(e.target.value)} className={inputClass} placeholder="Ex.: Call com o Bruno" autoFocus />
        </Field>
        {time >= '21:00' && <p className="text-sm text-warn">Depois das 21h não trabalhas. Põe mais cedo?</p>}
        <Button type="submit" variant="primary" className="w-full">
          Adicionar
        </Button>
      </form>
    </Sheet>
  )
}
