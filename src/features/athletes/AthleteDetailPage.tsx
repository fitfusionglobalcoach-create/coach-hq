import { useState } from 'react'
import { askConfirm } from '../../components/dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router'
import { db } from '../../db/db'
import { PACK_LABEL, WEEK_CHECK_LABEL, WEEK_CHECKS, type Athlete, type Testimonial } from '../../db/types'
import { useToday } from '../../app/hooks'
import { caseStudyTitle, ftpGain, ftpSeries, monthsSpan, wkg } from '../../domain/athletes'
import { weekStart } from '../../domain/content'
import { shortDate } from '../../domain/dates'
import { addFtpTest, deleteFtpTest, deleteTestimonial, saveSlot, saveTestimonial, toggleWeekCheck } from '../../db/repo'
import { waLink } from '../../integrations/whatsapp'
import { Button, Card, Check, Empty, Field, inputClass, PageHeader, SectionTitle, Sheet } from '../../components/ui'
import { useToast } from '../../components/toast'
import { FtpChart } from './FtpChart'
import { PAYMENT_LABEL } from './AthletesPage'

export function AthleteDetailPage() {
  const { id = '' } = useParams()
  const a = useLiveQuery(() => db.athletes.get(id), [id])
  if (!a) return <PageHeader title="Atleta" sub="A carregar…" />
  return <AthleteDetail a={a} />
}

function AthleteDetail({ a }: { a: Athlete }) {
  const today = useToday()
  const week = weekStart(today)
  const navigate = useNavigate()
  const toast = useToast()
  const tests = useLiveQuery(() => db.ftpTests.where('athleteId').equals(a.id).sortBy('date'), [a.id], [])
  const wk = useLiveQuery(() => db.athleteWeeks.get(`${a.id}:${week}`), [a.id, week])
  const testimonials = useLiveQuery(() => db.testimonials.where('athleteId').equals(a.id).toArray(), [a.id], [])
  const [testOpen, setTestOpen] = useState(false)
  const [tOpen, setTOpen] = useState<Testimonial | null>(null)

  const gain = ftpGain(a)
  const series = ftpSeries(a, tests)
  const months = monthsSpan(tests) ?? a.ftpMonths
  const [payLabel, payClass] = PAYMENT_LABEL[a.paymentStatus]
  const facts: [string, string | undefined][] = [
    ['Pack', a.pack ? PACK_LABEL[a.pack] : undefined],
    ['Valor', a.monthly ? `€${a.monthly}/mês` : undefined],
    ['Início', a.startDate ? shortDate(a.startDate) : undefined],
    ['Prova-alvo', a.targetRace],
    ['Peso', a.weight ? `${a.weight} kg` : undefined],
    ['W/kg', wkg(a.ftpNow, a.weight) ?? undefined],
    ['Última análise', a.lastAnalysis ? shortDate(a.lastAnalysis) : undefined],
    ['Próxima call', a.nextCall ? shortDate(a.nextCall) : undefined],
  ]

  return (
    <div>
      <PageHeader
        title={a.name}
        sub={
          <span>
            {a.active ? 'Ativo' : 'Inativo'} · <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${payClass}`}>{payLabel}</span>
          </span>
        }
        right={
          <Link to={`/atletas/${a.id}/editar`} className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 font-semibold">
            Editar
          </Link>
        }
      />
      <div className="px-4 pb-10">
        {a.active && (
          <>
            <SectionTitle>Esta semana</SectionTitle>
            <Card className="grid grid-cols-2 gap-x-2 !p-2">
              {WEEK_CHECKS.map((c) => (
                <div key={c} className="flex items-center">
                  <Check checked={!!wk?.checks.includes(c)} onChange={() => toggleWeekCheck(a.id, week, c)} label={WEEK_CHECK_LABEL[c]} />
                  <span className="text-sm">{WEEK_CHECK_LABEL[c]}</span>
                </div>
              ))}
            </Card>
          </>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          {a.trainingPeaksUrl ? (
            <a href={a.trainingPeaksUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line font-semibold">
              TrainingPeaks ↗
            </a>
          ) : (
            <Link to={`/atletas/${a.id}/editar`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-dashed border-line text-sm text-mute">
              + link TrainingPeaks
            </Link>
          )}
          <a
            href={waLink(`Olá ${a.name}! `, a.phone)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line font-semibold"
          >
            WhatsApp ↗
          </a>
        </div>

        <SectionTitle right={<Button variant="outline" className="!min-h-9 !px-3 !text-sm" onClick={() => setTestOpen(true)}>+ Teste FTP</Button>}>
          FTP
        </SectionTitle>
        <Card>
          {gain && (
            <div className="mb-1 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold">+{gain.watts} W</span>
              <span className="text-sm text-mute">
                +{gain.pct}%{months ? ` em ${months} ${months === 1 ? 'mês' : 'meses'}` : ''}
              </span>
            </div>
          )}
          <FtpChart points={series} />
          {tests.length > 0 && (
            <table className="mt-2 w-full text-sm">
              <thead className="text-left text-xs uppercase text-mute">
                <tr>
                  <th className="py-1">Data</th>
                  <th className="py-1 text-right">FTP</th>
                  <th className="py-1 text-right">Peso</th>
                  <th className="py-1 text-right">W/kg</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tests.map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="py-1.5">{shortDate(t.date)} {t.date.slice(0, 4)}</td>
                    <td className="py-1.5 text-right tabular-nums">{t.ftp} W</td>
                    <td className="py-1.5 text-right tabular-nums">{t.weight ? `${t.weight} kg` : '—'}</td>
                    <td className="py-1.5 text-right tabular-nums">{wkg(t.ftp, t.weight) ?? '—'}</td>
                    <td className="w-10 text-right">
                      <button type="button" aria-label="Apagar teste" className="min-h-9 min-w-9 text-mute" onClick={() => deleteFtpTest(t.id)}>
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <SectionTitle>Caso de sucesso → conteúdo</SectionTitle>
        <Card>
          <p className="text-sm">“{caseStudyTitle(a, months)}”</p>
          {!a.contentConsent && <p className="mt-2 text-sm text-warn">Falta autorização para usar o caso em conteúdo (Editar → autorização).</p>}
          <Button
            variant="primary"
            className="mt-3 w-full"
            disabled={!a.contentConsent || !gain}
            onClick={async () => {
              await saveSlot({
                id: crypto.randomUUID(),
                date: today,
                time: '18:00',
                platform: 'ig',
                format: 'reel',
                pillar: 'resultados',
                status: 'ideia',
                title: caseStudyTitle(a, months),
                scriptId: 's-1',
                metrics: {},
                notes: `Caso: ${a.name}`,
              })
              toast('Ideia criada em Conteúdo')
              navigate('/conteudo')
            }}
          >
            Criar Reel de resultado
          </Button>
        </Card>

        <SectionTitle
          right={
            <Button
              variant="outline"
              className="!min-h-9 !px-3 !text-sm"
              onClick={() => setTOpen({ id: crypto.randomUUID(), athleteId: a.id, text: '', authorized: false, scope: 'site, instagram', createdAt: new Date().toISOString() })}
            >
              + Testemunho
            </Button>
          }
        >
          Testemunhos
        </SectionTitle>
        {testimonials.length ? (
          <div className="space-y-2">
            {testimonials.map((t) => (
              <Card key={t.id} onClick={() => setTOpen(t)}>
                <p className="whitespace-pre-wrap text-sm">“{t.text || '(vídeo)'}”</p>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className={t.authorized ? 'text-ok' : 'text-warn'}>
                    {t.authorized ? `✓ Autorizado${t.authorizedAt ? ` ${shortDate(t.authorizedAt)}` : ''} · ${t.scope}` : '⚠ Sem autorização'}
                  </span>
                  {t.videoUrl && <span className="text-brand-2">vídeo</span>}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Empty>Ainda sem testemunho. Pede um e guarda-o aqui para não o perderes.</Empty>
        )}

        <SectionTitle>Dados</SectionTitle>
        <Card className="!p-0">
          <dl className="divide-y divide-line">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 px-4 py-2.5 text-sm">
                <dt className="text-mute">{k}</dt>
                <dd className={v ? '' : 'text-mute/50'}>{v || '—'}</dd>
              </div>
            ))}
          </dl>
        </Card>
        {a.notes && <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-panel-2 p-3 text-sm">{a.notes}</p>}
      </div>

      <FtpTestSheet open={testOpen} onClose={() => setTestOpen(false)} athlete={a} today={today} />
      <TestimonialSheet t={tOpen} onClose={() => setTOpen(null)} today={today} />
    </div>
  )
}

function FtpTestSheet({ open, onClose, athlete, today }: { open: boolean; onClose: () => void; athlete: Athlete; today: string }) {
  const [date, setDate] = useState(today)
  const [ftp, setFtp] = useState('')
  const [weight, setWeight] = useState(athlete.weight ? String(athlete.weight) : '')
  return (
    <Sheet open={open} onClose={onClose} title="Teste FTP">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!ftp) return
          await addFtpTest({ athleteId: athlete.id, date, ftp: Number(ftp), weight: weight ? Number(weight) : undefined })
          setFtp('')
          onClose()
        }}
      >
        <Field label="Data">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="FTP (W)">
            <input type="number" inputMode="numeric" value={ftp} onChange={(e) => setFtp(e.target.value)} className={inputClass} required />
          </Field>
          <Field label="Peso (kg)">
            <input type="number" inputMode="decimal" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <p className="text-xs text-mute">O teste mais recente passa a ser o FTP atual do atleta.</p>
        <Button type="submit" variant="primary" className="w-full">
          Guardar
        </Button>
      </form>
    </Sheet>
  )
}

function TestimonialSheet({ t, onClose, today }: { t: Testimonial | null; onClose: () => void; today: string }) {
  const [draft, setDraft] = useState<Testimonial | null>(null)
  const cur = draft && t && draft.id === t.id ? draft : t
  if (!cur) return null
  const set = (patch: Partial<Testimonial>) => setDraft({ ...cur, ...patch })
  return (
    <Sheet open={!!t} onClose={() => { setDraft(null); onClose() }} title="Testemunho">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          await saveTestimonial(cur)
          setDraft(null)
          onClose()
        }}
      >
        <Field label="Texto">
          <textarea value={cur.text} onChange={(e) => set({ text: e.target.value })} rows={5} className={`${inputClass} py-2`} placeholder="Copia aqui a mensagem / transcrição" />
        </Field>
        <Field label="Link do vídeo (Drive/iCloud)">
          <input value={cur.videoUrl ?? ''} onChange={(e) => set({ videoUrl: e.target.value || undefined })} className={inputClass} inputMode="url" />
        </Field>
        <div className="flex items-center rounded-xl border border-line">
          <Check
            checked={cur.authorized}
            onChange={() => set({ authorized: !cur.authorized, authorizedAt: !cur.authorized ? today : undefined })}
            label="Autorizou publicar"
          />
          <span className="text-sm">Autorizou publicar {cur.authorizedAt && `(${shortDate(cur.authorizedAt)})`}</span>
        </div>
        <Field label="Onde pode ser usado">
          <input value={cur.scope} onChange={(e) => set({ scope: e.target.value })} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="danger"
            onClick={async () => {
              if (!(await askConfirm('Apagar testemunho?'))) return
              await deleteTestimonial(cur.id)
              setDraft(null)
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

