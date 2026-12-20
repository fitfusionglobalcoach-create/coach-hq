import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { PRODUCT_KIND_LABEL, type Product } from '../../db/types'
import { euros, productStats } from '../../domain/finance'
import { saveProduct } from '../../db/repo'
import { Button, Card, Field, inputClass, PageHeader, Sheet } from '../../components/ui'

const KIND_STYLE: Record<Product['kind'], string> = {
  subscricao: 'bg-brand/20 text-brand-2',
  unico: 'bg-panel-2 text-white',
  afiliado: 'bg-panel-2 text-mute',
  futuro: 'bg-panel-2 text-mute',
}

export function ProductsPage() {
  const products = useLiveQuery(() => db.products.orderBy('order').toArray(), [], [])
  const revenue = useLiveQuery(() => db.revenue.toArray(), [], [])
  const athletes = useLiveQuery(() => db.athletes.toArray(), [], [])
  const [edit, setEdit] = useState<Product | null>(null)

  return (
    <div>
      <PageHeader title="Produtos" sub="Escada de preços · no site mostrar “from €59”" />
      <div className="space-y-2 px-4 pb-10 pt-4">
        {products.map((p, i) => {
          const st = productStats(p, revenue, athletes)
          return (
            <Card key={p.id} onClick={() => setEdit(p)}>
              <div className="flex items-start gap-3">
                <span className="font-display text-2xl font-extrabold text-mute/60">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold leading-tight">{p.name}</h2>
                    <span className="shrink-0 font-display text-2xl font-extrabold leading-none">
                      {p.price != null ? `€${p.price}` : '—'}
                      <span className="text-sm font-semibold text-mute">{p.unit}</span>
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-white/75">{p.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${KIND_STYLE[p.kind]}`}>{PRODUCT_KIND_LABEL[p.kind]}</span>
                    {p.kind !== 'futuro' && p.kind !== 'afiliado' && (
                      <span className="text-mute">
                        {p.kind === 'subscricao' ? `${st.active} ativos` : `${st.sold} vendidos`} · {euros(st.revenue)} receita
                      </span>
                    )}
                    {st.spotsLeft != null && (
                      <span className={st.spotsLeft === 0 ? 'font-semibold text-bad' : 'font-semibold text-warn'}>
                        {st.spotsLeft}/{p.spots} vagas
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      <ProductSheet p={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function ProductSheet({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const [draft, setDraft] = useState<Product | null>(null)
  const cur = draft?.id === p?.id ? draft : p
  if (!cur) return null
  const set = (patch: Partial<Product>) => setDraft({ ...cur, ...patch })
  const num = (v: string) => (v === '' ? undefined : Number(v))
  return (
    <Sheet open={!!p} onClose={() => { setDraft(null); onClose() }} title={cur.name}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          await saveProduct(cur)
          setDraft(null)
          onClose()
        }}
      >
        <Field label="Nome">
          <input value={cur.name} onChange={(e) => set({ name: e.target.value })} className={inputClass} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Preço €">
            <input type="number" inputMode="numeric" value={cur.price ?? ''} onChange={(e) => set({ price: num(e.target.value) })} className={inputClass} />
          </Field>
          <Field label="Unidade">
            <input value={cur.unit} onChange={(e) => set({ unit: e.target.value })} className={inputClass} placeholder="/mês" />
          </Field>
          <Field label="Vagas">
            <input type="number" inputMode="numeric" value={cur.spots ?? ''} onChange={(e) => set({ spots: num(e.target.value) })} className={inputClass} />
          </Field>
        </div>
        <Field label="Descrição">
          <textarea value={cur.description} onChange={(e) => set({ description: e.target.value })} rows={3} className={`${inputClass} py-2`} />
        </Field>
        <Button type="submit" variant="primary" className="w-full">
          Guardar
        </Button>
      </form>
    </Sheet>
  )
}
