import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router'
import { db } from '../../db/db'
import { LEAD_ORIGINS, ORIGIN_LABEL, PACK_LABEL, PACK_PRICE, PACKS, type Lead } from '../../db/types'
import { newLead } from '../../domain/leads'
import { toISODate } from '../../domain/dates'
import { saveLead } from '../../db/repo'
import { Button, Field, inputClass, PageHeader, Segmented } from '../../components/ui'

export function LeadFormPage() {
  const { id } = useParams()
  const existing = useLiveQuery(async () => (id ? ((await db.leads.get(id)) ?? null) : null), [id])
  if (id && existing === undefined) return <PageHeader title="Editar lead" sub="A carregar…" />
  return <LeadForm key={id ?? 'new'} initial={existing ?? null} />
}

const num = (v: string) => (v.trim() === '' ? undefined : Number(v))

function LeadForm({ initial }: { initial: Lead | null }) {
  const navigate = useNavigate()
  const [lead, setLead] = useState<Lead>(
    () => initial ?? newLead({ name: '', nextActionDate: toISODate() }),
  )
  const set = <K extends keyof Lead>(k: K, v: Lead[K]) => setLead((l) => ({ ...l, [k]: v }))

  return (
    <div>
      <PageHeader title={initial ? 'Editar lead' : 'Novo lead'} />
      <form
        className="space-y-4 px-4 pb-10 pt-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!lead.name.trim()) return
          await saveLead({ ...lead, name: lead.name.trim(), handle: lead.handle.trim() }, !initial)
          navigate(`/leads/${lead.id}`, { replace: true })
        }}
      >
        <Field label="Nome *">
          <input required value={lead.name} onChange={(e) => set('name', e.target.value)} className={inputClass} autoFocus={!initial} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="@">
            <input value={lead.handle} onChange={(e) => set('handle', e.target.value)} className={inputClass} placeholder="@user" autoCapitalize="off" />
          </Field>
          <Field label="WhatsApp">
            <input value={lead.phone ?? ''} onChange={(e) => set('phone', e.target.value || undefined)} className={inputClass} inputMode="tel" placeholder="+351…" />
          </Field>
        </div>
        <Field label="Origem">
          <select value={lead.origin} onChange={(e) => set('origin', e.target.value as Lead['origin'])} className={inputClass}>
            {LEAD_ORIGINS.map((o) => (
              <option key={o} value={o}>
                {ORIGIN_LABEL[o]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Idioma das mensagens">
          <Segmented
            value={lead.lang}
            onChange={(v) => set('lang', v)}
            options={[
              { value: 'en', label: 'English' },
              { value: 'pt', label: 'Português' },
            ]}
          />
        </Field>
        <Field label="Prova-alvo">
          <input value={lead.targetRace} onChange={(e) => set('targetRace', e.target.value)} className={inputClass} placeholder="La Marmotte" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="FTP (W)">
            <input type="number" inputMode="numeric" value={lead.ftp ?? ''} onChange={(e) => set('ftp', num(e.target.value))} className={inputClass} />
          </Field>
          <Field label="Horas/semana">
            <input type="number" inputMode="decimal" value={lead.hoursPerWeek ?? ''} onChange={(e) => set('hoursPerWeek', num(e.target.value))} className={inputClass} />
          </Field>
        </div>
        <Field label="Objetivo 2027">
          <input value={lead.goal2027} onChange={(e) => set('goal2027', e.target.value)} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pack sugerido">
            <select
              value={lead.suggestedPack ?? ''}
              onChange={(e) => {
                const p = (e.target.value || undefined) as Lead['suggestedPack']
                setLead((l) => ({ ...l, suggestedPack: p, value: l.value ?? (p ? PACK_PRICE[p] : undefined) }))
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
          <Field label="Valor (€)">
            <input type="number" inputMode="numeric" value={lead.value ?? ''} onChange={(e) => set('value', num(e.target.value))} className={inputClass} />
          </Field>
        </div>
        <Field label="Próxima ação">
          <input value={lead.nextAction} onChange={(e) => set('nextAction', e.target.value)} className={inputClass} />
        </Field>
        <Field label="Data da próxima ação">
          <input type="date" value={lead.nextActionDate ?? ''} onChange={(e) => set('nextActionDate', e.target.value || undefined)} className={inputClass} />
        </Field>
        <Field label="Notas">
          <textarea value={lead.notes} onChange={(e) => set('notes', e.target.value)} rows={4} className={`${inputClass} py-2`} />
        </Field>
        <p className="text-xs text-mute">A fase muda-se na ficha do lead (passar a "A pensar" cria a sequência D+3/7/14).</p>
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
