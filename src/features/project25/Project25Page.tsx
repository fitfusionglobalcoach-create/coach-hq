import { useEffect, useState } from 'react'
import { askConfirm } from '../../components/dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router'
import { db } from '../../db/db'
import { EPISODE_STAGE_LABEL, EPISODE_STAGES, type Episode, type P25Week, type Race } from '../../db/types'
import { useToday } from '../../app/hooks'
import { addDays, shortDate } from '../../domain/dates'
import { weekStart } from '../../domain/content'
import { countdown, nextRace, p25WeekNumber, raceWhen, sortRaces, weeklyPost, wkg } from '../../domain/project25'
import { saveEpisode, saveP25Week, saveRace, saveSlot, toggleTask } from '../../db/repo'
import { Button, Card, Check, Chip, Field, inputClass, PageHeader, SectionTitle, Segmented, Sheet } from '../../components/ui'
import { copyText, useToast } from '../../components/toast'

type View = 'provas' | 'episodios' | 'semana'

export function Project25Page() {
  const [params, setParams] = useSearchParams()
  const view = (params.get('v') as View) ?? 'provas'
  return (
    <div>
      <PageHeader title="Project 25" sub="A caminho da La Marmotte · lançamento 1 jan 2027" />
      <div className="px-4 pt-3">
        <Segmented
          value={view}
          onChange={(v) => setParams({ v }, { replace: true })}
          options={[
            { value: 'provas', label: 'Provas' },
            { value: 'episodios', label: 'Episódios' },
            { value: 'semana', label: 'Semana' },
          ]}
        />
      </div>
      {view === 'provas' && <Races />}
      {view === 'episodios' && <Episodes />}
      {view === 'semana' && <WeekLog />}
    </div>
  )
}

function Races() {
  const today = useToday()
  const races = useLiveQuery(() => db.races.toArray(), [], [])
  const launch = useLiveQuery(() => db.tasks.where('list').equals('p25launch').sortBy('order'), [], [])
  const [edit, setEdit] = useState<Race | null>(null)
  const next = nextRace(races, today)
  const nextDays = next ? countdown(next, today) : undefined

  return (
    <div className="px-4 pb-10 pt-4">
      {next && (
        <div className="rounded-3xl border border-brand/50 bg-gradient-to-br from-brand/25 to-panel p-5">
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-2">Próxima prova</div>
          <div className="mt-1 font-display text-3xl font-extrabold uppercase leading-none">{next.name}</div>
          <div className="mt-3 flex items-baseline gap-2">
            {nextDays != null ? (
              <>
                <span className="font-display text-6xl font-extrabold leading-none tabular-nums">{nextDays}</span>
                <span className="text-mute">dias · {raceWhen(next)}</span>
              </>
            ) : (
              <span className="text-mute">{raceWhen(next)}</span>
            )}
          </div>
        </div>
      )}

      {launch.length > 0 && today <= '2027-01-15' && (
        <>
          <SectionTitle>Lançamento 1 jan</SectionTitle>
          <Card className="!p-2">
            {launch.map((t) => (
              <div key={t.id} className="flex items-center">
                <Check checked={t.done} onChange={() => toggleTask(t)} label={t.text} />
                <span className={`text-sm ${t.done ? 'text-mute line-through' : ''}`}>{t.text}</span>
              </div>
            ))}
          </Card>
        </>
      )}

      <SectionTitle>Calendário 2027</SectionTitle>
      <ol className="space-y-2">
        {sortRaces(races).map((r) => {
          const d = countdown(r, today)
          const past = d != null && d < 0
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setEdit(r)}
                className={`flex w-full items-center gap-3 rounded-2xl border bg-panel p-3 text-left active:bg-panel-2 ${r.target ? 'border-brand' : 'border-line'} ${past ? 'opacity-50' : ''}`}
              >
                <div className="w-14 shrink-0 text-center">
                  {d != null ? (
                    <>
                      <div className="font-display text-2xl font-extrabold leading-none tabular-nums">{past ? '✓' : d}</div>
                      <div className="text-[11px] text-mute">{past ? 'feito' : 'dias'}</div>
                    </>
                  ) : (
                    <div className="text-xs font-semibold text-warn">a confirmar</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">
                    {r.name} {r.target && <span className="text-xs text-brand-2">· prova-alvo</span>}
                  </div>
                  <div className="text-xs text-mute">
                    {raceWhen(r)}
                    {r.place && ` · ${r.place}`}
                  </div>
                  {r.note && <div className="text-xs text-mute/80">{r.note}</div>}
                </div>
              </button>
            </li>
          )
        })}
      </ol>
      <Button
        variant="outline"
        className="mt-3 w-full"
        onClick={() => setEdit({ id: crypto.randomUUID(), name: '', month: today.slice(0, 7), place: '', note: '' })}
      >
        + Prova
      </Button>
      <RaceSheet race={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function RaceSheet({ race, onClose }: { race: Race | null; onClose: () => void }) {
  const [r, setR] = useState<Race | null>(race)
  useEffect(() => {
    setR(race)
  }, [race])
  if (!r) return null
  return (
    <Sheet open={!!race} onClose={onClose} title={r.name || 'Nova prova'}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!r.name.trim()) return
          await saveRace({ ...r, month: r.date ? r.date.slice(0, 7) : r.month })
          onClose()
        }}
      >
        <Field label="Nome">
          <input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} className={inputClass} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data (se souberes)">
            <input type="date" value={r.date ?? ''} onChange={(e) => setR({ ...r, date: e.target.value || undefined })} className={inputClass} />
          </Field>
          <Field label="Mês">
            <input type="month" value={r.month} onChange={(e) => setR({ ...r, month: e.target.value })} className={inputClass} />
          </Field>
        </div>
        <Field label="Local">
          <input value={r.place} onChange={(e) => setR({ ...r, place: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Nota">
          <input value={r.note} onChange={(e) => setR({ ...r, note: e.target.value })} className={inputClass} />
        </Field>
        <div className="flex items-center rounded-xl border border-line">
          <Check checked={!!r.target} onChange={() => setR({ ...r, target: !r.target })} label="Prova-alvo" />
          <span className="text-sm">Prova-alvo</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="danger"
            onClick={async () => {
              if (!(await askConfirm('Apagar prova?'))) return
              await db.races.delete(r.id)
              onClose()
            }}
          >
            Apagar
          </Button>
          <Button type="submit" variant="primary">
            Guardar
          </Button>
        </div>
      </form>
    </Sheet>
  )
}

function Episodes() {
  const episodes = useLiveQuery(() => db.episodes.orderBy('number').toArray(), [], [])
  const [edit, setEdit] = useState<Episode | null>(null)
  const totalViews = episodes.reduce((s, e) => s + (e.views ?? 0), 0)
  return (
    <div className="space-y-2 px-4 pb-10 pt-4">
      <p className="text-sm text-mute">
        YouTube de 2 em 2 semanas · {episodes.filter((e) => e.stage === 'publicado').length} publicados · {totalViews.toLocaleString('pt-PT')} views
      </p>
      {episodes.map((e) => (
        <Card key={e.id} onClick={() => setEdit(e)}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase text-brand-2">Episódio {e.number}</div>
              <div className="font-semibold">{e.title}</div>
              <div className="text-xs text-mute">
                {e.publishDate ? `Publicação ${shortDate(e.publishDate)}` : 'Sem data'}
                {e.views != null && ` · ${e.views.toLocaleString('pt-PT')} views`}
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-panel-2 px-2 py-0.5 text-xs font-semibold">{EPISODE_STAGE_LABEL[e.stage]}</span>
          </div>
          <div className="mt-3 flex gap-1">
            {EPISODE_STAGES.map((s, i) => (
              <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= EPISODE_STAGES.indexOf(e.stage) ? 'bg-brand' : 'bg-panel-2'}`} />
            ))}
          </div>
          {e.notes && <p className="mt-2 text-sm text-white/75">{e.notes}</p>}
        </Card>
      ))}
      <Button
        variant="outline"
        className="w-full"
        onClick={() => {
          const last = episodes.at(-1)
          setEdit({
            id: crypto.randomUUID(),
            number: (last?.number ?? 0) + 1,
            title: '',
            stage: 'ideia',
            publishDate: last?.publishDate ? addDays(last.publishDate, 14) : undefined,
            notes: '',
          })
        }}
      >
        + Episódio
      </Button>
      <EpisodeSheet ep={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function EpisodeSheet({ ep, onClose }: { ep: Episode | null; onClose: () => void }) {
  const [e, setE] = useState<Episode | null>(ep)
  useEffect(() => {
    setE(ep)
  }, [ep])
  if (!e) return null
  return (
    <Sheet open={!!ep} onClose={onClose} title={`Episódio ${e.number}`}>
      <form
        className="space-y-3"
        onSubmit={async (ev) => {
          ev.preventDefault()
          await saveEpisode(e)
          onClose()
        }}
      >
        <Field label="Título / ideia">
          <input value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} className={inputClass} required />
        </Field>
        <Field label="Estado">
          <div className="flex flex-wrap gap-2">
            {EPISODE_STAGES.map((s) => (
              <Chip key={s} active={e.stage === s} onClick={() => setE({ ...e, stage: s })}>
                {EPISODE_STAGE_LABEL[s]}
              </Chip>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Publicação">
            <input type="date" value={e.publishDate ?? ''} onChange={(x) => setE({ ...e, publishDate: x.target.value || undefined })} className={inputClass} />
          </Field>
          <Field label="Views">
            <input
              type="number"
              inputMode="numeric"
              value={e.views ?? ''}
              onChange={(x) => setE({ ...e, views: x.target.value === '' ? undefined : Number(x.target.value) })}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Notas">
          <textarea value={e.notes} onChange={(x) => setE({ ...e, notes: x.target.value })} rows={3} className={`${inputClass} py-2`} />
        </Field>
        <p className="text-xs text-mute">Equipamento: iPhone 17 Pro Max, iPhone 16, drone DJI Neo 2, uma luz, microfone de lapela.</p>
        <Button type="submit" variant="primary" className="w-full">
          Guardar
        </Button>
      </form>
    </Sheet>
  )
}

function WeekLog() {
  const today = useToday()
  const toast = useToast()
  const [week, setWeek] = useState(() => weekStart(today))
  const weeks = useLiveQuery(() => db.p25Weeks.orderBy('weekStart').toArray(), [], [])
  const races = useLiveQuery(() => db.races.toArray(), [], [])
  const stored = weeks.find((w) => w.weekStart === week)
  const [draft, setDraft] = useState<P25Week>({ weekStart: week, notes: '' })
  useEffect(() => {
    setDraft(stored ?? { weekStart: week, notes: '' })
  }, [week, stored])

  const prev = [...weeks].reverse().find((w) => w.weekStart < week)
  const post = weeklyPost(draft, prev, nextRace(races, today), today)
  const num = (v: string) => (v === '' ? undefined : Number(v))
  const ratio = wkg(draft.ftp, draft.weight)
  const n = p25WeekNumber(week)

  return (
    <div className="px-4 pb-10 pt-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" className="!px-3" aria-label="Semana anterior" onClick={() => setWeek(addDays(week, -7))}>
          ‹
        </Button>
        <div className="text-center">
          <div className="font-display text-xl font-extrabold uppercase">{n >= 1 ? `Semana ${n}` : 'Pré-lançamento'}</div>
          <div className="text-xs text-mute">
            {shortDate(week)} – {shortDate(addDays(week, 6))}
          </div>
        </div>
        <Button variant="outline" className="!px-3" aria-label="Semana seguinte" onClick={() => setWeek(addDays(week, 7))}>
          ›
        </Button>
      </div>

      <form
        className="mt-4 space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          await saveP25Week(draft)
          toast('Semana guardada')
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Peso (kg)">
            <input type="number" inputMode="decimal" step="0.1" value={draft.weight ?? ''} onChange={(e) => setDraft({ ...draft, weight: num(e.target.value) })} className={inputClass} />
          </Field>
          <Field label="FTP (W)">
            <input type="number" inputMode="numeric" value={draft.ftp ?? ''} onChange={(e) => setDraft({ ...draft, ftp: num(e.target.value) })} className={inputClass} />
          </Field>
          <Field label="Horas">
            <input type="number" inputMode="decimal" step="0.5" value={draft.hours ?? ''} onChange={(e) => setDraft({ ...draft, hours: num(e.target.value) })} className={inputClass} />
          </Field>
          <Field label="Km">
            <input type="number" inputMode="numeric" value={draft.km ?? ''} onChange={(e) => setDraft({ ...draft, km: num(e.target.value) })} className={inputClass} />
          </Field>
        </div>
        <Field label="O que aconteceu (EN)">
          <textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={2} className={`${inputClass} py-2`} placeholder="Best session: 3×15 min at 290 W…" />
        </Field>
        {ratio && (
          <div className="rounded-xl bg-panel-2 p-3 text-center">
            <span className="font-display text-3xl font-extrabold">{ratio.toFixed(2)}</span> <span className="text-mute">W/kg</span>
          </div>
        )}
        <Button type="submit" variant="primary" className="w-full">
          Guardar semana
        </Button>
      </form>

      <SectionTitle>Post “watts & weight”</SectionTitle>
      <Card>
        <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed">{post}</pre>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="primary" onClick={async () => toast((await copyText(post)) ? 'Copiado' : 'Não foi possível copiar')}>
            Copiar
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              await saveSlot({
                id: crypto.randomUUID(),
                date: today,
                time: '18:00',
                platform: 'ig',
                format: 'reel',
                pillar: 'project25',
                status: 'guiao',
                title: `Project 25 · Week ${n} — watts & weight`,
                scriptId: 's-4',
                metrics: {},
                notes: post,
              })
              toast('Slot criado em Conteúdo (hoje 18h)')
            }}
          >
            Criar slot
          </Button>
        </div>
      </Card>

      {weeks.length > 0 && (
        <>
          <SectionTitle>Histórico</SectionTitle>
          <div className="overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-panel-2 text-left text-xs uppercase text-mute">
                <tr>
                  <th className="p-2.5">Sem.</th>
                  <th className="p-2.5 text-right">kg</th>
                  <th className="p-2.5 text-right">FTP</th>
                  <th className="p-2.5 text-right">W/kg</th>
                  <th className="p-2.5 text-right">h</th>
                  <th className="p-2.5 text-right">km</th>
                </tr>
              </thead>
              <tbody>
                {[...weeks].reverse().map((w) => (
                  <tr key={w.weekStart} className="border-t border-line" onClick={() => setWeek(w.weekStart)}>
                    <td className="p-2.5">{p25WeekNumber(w.weekStart)}</td>
                    <td className="p-2.5 text-right tabular-nums">{w.weight ?? '—'}</td>
                    <td className="p-2.5 text-right tabular-nums">{w.ftp ?? '—'}</td>
                    <td className="p-2.5 text-right tabular-nums">{wkg(w.ftp, w.weight)?.toFixed(2) ?? '—'}</td>
                    <td className="p-2.5 text-right tabular-nums">{w.hours ?? '—'}</td>
                    <td className="p-2.5 text-right tabular-nums">{w.km ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
