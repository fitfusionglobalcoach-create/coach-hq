import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router'
import { db } from '../../db/db'
import { PACK_LABEL, PACK_PRICE, PACKS, type Athlete } from '../../db/types'
import { saveAthlete } from '../../db/repo'
import { toISODate } from '../../domain/dates'
import { Button, Check, Field, inputClass, PageHeader } from '../../components/ui'

const num = (v: string) => (v.trim() === '' ? undefined : Number(v))

export function AthleteFormPage() {
  const { id } = useParams()
  const existing = useLiveQuery(async () => (id ? ((await db.athletes.get(id)) ?? null) : null), [id])
  if (id && existing === undefined) return <PageHeader title="Atleta" sub="A carregar…" />
  return <AthleteForm key={id ?? 'new'} initial={existing ?? null} />
}

function AthleteForm({ initial }: { initial: Athlete | null }) {
  const navigate = useNavigate()
  const [a, setA] = useState<Athlete>(
    () =>
      initial ?? {
        id: crypto.randomUUID(),
        name: '',
        targetRace: '',
        notes: '',
        paymentStatus: 'em_dia',
        active: true,
        startDate: toISODate(),
      },
  )
  const set = <K extends keyof Athlete>(k: K, v: Athlete[K]) => setA((x) => ({ ...x, [k]: v }))

  return (
    <div>
      <PageHeader title={initial ? 'Editar atleta' : 'Novo atleta'} />
      <form
        className="space-y-4 px-4 pb-10 pt-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!a.name.trim()) return
          await saveAthlete({ ...a, name: a.name.trim() })
          navigate(`/atletas/${a.id}`, { replace: true })
        }}
      >
        <Field label="Nome *">
          <input required value={a.name} onChange={(e) => set('name', e.target.value)} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pack">
            <select
              value={a.pack ?? ''}
              onChange={(e) => {
                const p = (e.target.value || undefined) as Athlete['pack']
                setA((x) => ({ ...x, pack: p, monthly: x.monthly ?? (p ? PACK_PRICE[p] : undefined) }))
              }}
              className={inputClass}
            >
              <option value="">—</option>
              {PACKS.map((p) => (
                <option key={p} value={p}>
                  {PACK_LABEL[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="€/mês">
            <input type="number" inputMode="numeric" value={a.monthly ?? ''} onChange={(e) => set('monthly', num(e.target.value))} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Início">
            <input type="date" value={a.startDate ?? ''} onChange={(e) => set('startDate', e.target.value || undefined)} className={inputClass} />
          </Field>
          <Field label="Pagamento">
            <select value={a.paymentStatus} onChange={(e) => set('paymentStatus', e.target.value as Athlete['paymentStatus'])} className={inputClass}>
              <option value="em_dia">Pago</option>
              <option value="pendente">Pendente</option>
              <option value="atrasado">Atrasado</option>
              <option value="n_a">—</option>
            </select>
          </Field>
        </div>
        <Field label="Prova-alvo">
          <input value={a.targetRace} onChange={(e) => set('targetRace', e.target.value)} className={inputClass} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="FTP inicial">
            <input type="number" inputMode="numeric" value={a.ftpStart ?? ''} onChange={(e) => set('ftpStart', num(e.target.value))} className={inputClass} />
          </Field>
          <Field label="FTP atual">
            <input type="number" inputMode="numeric" value={a.ftpNow ?? ''} onChange={(e) => set('ftpNow', num(e.target.value))} className={inputClass} />
          </Field>
          <Field label="Peso kg">
            <input type="number" inputMode="decimal" step="0.1" value={a.weight ?? ''} onChange={(e) => set('weight', num(e.target.value))} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Última análise">
            <input type="date" value={a.lastAnalysis ?? ''} onChange={(e) => set('lastAnalysis', e.target.value || undefined)} className={inputClass} />
          </Field>
          <Field label="Próxima call">
            <input type="date" value={a.nextCall ?? ''} onChange={(e) => set('nextCall', e.target.value || undefined)} className={inputClass} />
          </Field>
        </div>
        <Field label="Link TrainingPeaks">
          <input value={a.trainingPeaksUrl ?? ''} onChange={(e) => set('trainingPeaksUrl', e.target.value || undefined)} className={inputClass} inputMode="url" placeholder="https://app.trainingpeaks.com/…" />
        </Field>
        <Field label="WhatsApp">
          <input value={a.phone ?? ''} onChange={(e) => set('phone', e.target.value || undefined)} className={inputClass} inputMode="tel" placeholder="+351…" />
        </Field>
        <div className="space-y-1 rounded-xl border border-line">
          <div className="flex items-center">
            <Check checked={a.active} onChange={() => setA((x) => ({ ...x, active: !x.active, endDate: x.active ? toISODate() : undefined }))} label="Ativo" />
            <span className="text-sm">Ativo</span>
          </div>
          <div className="flex items-center">
            <Check checked={!!a.contentConsent} onChange={() => set('contentConsent', !a.contentConsent)} label="Autoriza usar o caso em conteúdo" />
            <span className="text-sm">Autoriza usar o caso (watts) em conteúdo</span>
          </div>
        </div>
        <Field label="Notas">
          <textarea value={a.notes} onChange={(e) => set('notes', e.target.value)} rows={4} className={`${inputClass} py-2`} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            Guardar
          </Button>
        </div>
      </form>
    </div>
  )
}
