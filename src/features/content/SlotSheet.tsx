import { useEffect, useState } from 'react'
import { askConfirm } from '../../components/dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import {
  FORMAT_LABEL,
  FORMATS,
  PILLAR_SHORT,
  PILLARS,
  PLATFORM_LABEL,
  PLATFORMS,
  SLOT_STATUSES,
  STATUS_LABEL,
  type ContentSlot,
  type SlotMetrics,
} from '../../db/types'
import { markHookUsed, saveSlot } from '../../db/repo'
import { Button, Chip, Field, inputClass, Sheet } from '../../components/ui'
import { CTA_RULE } from '../../domain/content'

const METRICS: [keyof SlotMetrics, string][] = [
  ['views', 'Views'],
  ['comments', 'Comentários'],
  ['followers', 'Seguidores'],
  ['dms', 'DMs geradas'],
]

export function SlotSheet({ slot, onClose }: { slot: ContentSlot | null; onClose: () => void }) {
  const [s, setS] = useState<ContentSlot | null>(slot)
  useEffect(() => {
    setS(slot)
  }, [slot])
  const hooks = useLiveQuery(() => db.hooks.orderBy('order').toArray(), [], [])
  const scripts = useLiveQuery(() => db.scripts.orderBy('order').toArray(), [], [])
  if (!s) return null
  const set = <K extends keyof ContentSlot>(k: K, v: ContentSlot[K]) => setS({ ...s, [k]: v })
  const script = scripts.find((x) => x.id === s.scriptId)

  return (
    <Sheet open={!!slot} onClose={onClose} title={`${PLATFORM_LABEL[s.platform]} · ${FORMAT_LABEL[s.format]}`}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          await saveSlot(s)
          onClose()
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            <input type="date" value={s.date} onChange={(e) => set('date', e.target.value)} className={inputClass} required />
          </Field>
          <Field label="Hora">
            <input type="time" value={s.time} onChange={(e) => set('time', e.target.value)} className={inputClass} required />
          </Field>
        </div>
        <Field label="Título / ideia">
          <textarea value={s.title} onChange={(e) => set('title', e.target.value)} rows={2} className={`${inputClass} py-2`} placeholder="Escolhe um hook ou escreve a ideia" />
        </Field>
        <Field label="Hook">
          <select
            value={s.hookId ?? ''}
            onChange={async (e) => {
              const h = hooks.find((x) => x.id === e.target.value)
              setS({ ...s, hookId: h?.id, title: h && !s.title ? h.text : s.title, pillar: s.pillar ?? h?.pillar })
              if (h) await markHookUsed(h)
            }}
            className={inputClass}
          >
            <option value="">—</option>
            {hooks.map((h) => (
              <option key={h.id} value={h.id}>
                {h.text}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Pilar">
          <div className="flex flex-wrap gap-2">
            {PILLARS.map((p) => (
              <Chip key={p} active={s.pillar === p} onClick={() => set('pillar', s.pillar === p ? undefined : p)}>
                {PILLAR_SHORT[p]}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="Estado">
          <div className="flex flex-wrap gap-2">
            {SLOT_STATUSES.map((st) => (
              <Chip key={st} active={s.status === st} onClick={() => set('status', st)}>
                {STATUS_LABEL[st]}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="Guião">
          <select value={s.scriptId ?? ''} onChange={(e) => set('scriptId', e.target.value || undefined)} className={inputClass}>
            <option value="">—</option>
            {scripts.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
        </Field>
        {script && (
          <div className="rounded-xl bg-panel-2 p-3 text-sm">
            <div className="text-xs uppercase text-mute">No ecrã</div>
            <div className="mb-2">{script.onScreen}</div>
            <ol className="list-decimal space-y-0.5 pl-5 text-white/85">
              {script.shots.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ol>
            <div className="mt-2 text-brand-2">CTA: {script.cta}</div>
          </div>
        )}
        <p className="text-xs text-mute">{CTA_RULE}</p>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Plataforma">
            <select value={s.platform} onChange={(e) => set('platform', e.target.value as ContentSlot['platform'])} className={inputClass}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {PLATFORM_LABEL[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Formato">
            <select value={s.format} onChange={(e) => set('format', e.target.value as ContentSlot['format'])} className={inputClass}>
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {FORMAT_LABEL[f]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {s.status === 'publicado' && (
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">Métricas</div>
            <div className="grid grid-cols-2 gap-3">
              {METRICS.map(([k, label]) => (
                <Field key={k} label={label}>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={s.metrics[k] ?? ''}
                    onChange={(e) => set('metrics', { ...s.metrics, [k]: e.target.value === '' ? undefined : Number(e.target.value) })}
                    className={inputClass}
                  />
                </Field>
              ))}
            </div>
          </div>
        )}
        <Field label="Notas">
          <textarea value={s.notes} onChange={(e) => set('notes', e.target.value)} rows={2} className={`${inputClass} py-2`} />
        </Field>
        {s.repostOf && <p className="text-xs text-mute">Repost do Reel das 18h: título, pilar e hook seguem o Reel enquanto não for publicado.</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="danger"
            onClick={async () => {
              if (!(await askConfirm('Apagar este slot?'))) return
              await db.contentSlots.delete(s.id)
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
