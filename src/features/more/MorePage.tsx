import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { downloadJSON, exportBackup, importBackup, parseBackup } from '../../db/backup'
import { toISODate, shortDate } from '../../domain/dates'
import { Button, Card, PageHeader, SectionTitle } from '../../components/ui'
import { useToast } from '../../components/toast'

const ROADMAP = [['Fase 4', 'App instalável offline, sincronização Supabase, login, deploy']]

const LINKS: [string, string, string][] = [
  ['/financas', '€ Finanças', 'Meta do mês, MRR, churn, calculadora do funil'],
  ['/produtos', '◇ Produtos', 'Escada de preços, vagas, vendidos, receita'],
  ['/project25', '▲ Project 25', 'Provas 2027, episódios, watts & weight'],
  ['/correcoes', '✓ Correções pendentes', 'Ex-pro → U23, site antigo, bio, destaques…'],
  ['/mensagens', '✉ Mensagens prontas', 'Outreach, follow-ups, preço, parcerias · PT/EN'],
]

export function MorePage() {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const lastBackup = useLiveQuery(async () => (await db.settings.get('lastBackup'))?.value as string | undefined, [])
  const counts = useLiveQuery(async () => ({ leads: await db.leads.count(), days: await db.dayLogs.count() }), [])

  return (
    <div>
      <PageHeader title="Mais" sub="Negócio, Project 25, mensagens e backup" />
      <div className="px-4 pb-10">
        <div className="mt-4 space-y-2">
          {LINKS.map(([to, title, sub]) => (
            <Link key={to} to={to} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-line bg-panel px-4 py-2 active:bg-panel-2">
              <span className="min-w-0">
                <span className="block font-semibold">{title}</span>
                <span className="block truncate text-sm text-mute">{sub}</span>
              </span>
              <span className="text-mute">›</span>
            </Link>
          ))}
        </div>
        <SectionTitle>Backup</SectionTitle>
        <Card>
          <p className="text-sm text-white/85">
            Os dados ficam guardados neste telemóvel. Exporta um backup todas as semanas (guarda no iCloud/Drive).
          </p>
          <p className="mt-2 text-sm text-mute">
            Último backup: {lastBackup ? shortDate(toISODate(new Date(lastBackup))) : 'nunca'}
            {counts && ` · ${counts.leads} leads · ${counts.days} dias registados`}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              variant="primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                const data = await exportBackup(db)
                downloadJSON(data, `coach-hq-${toISODate()}.json`)
                setBusy(false)
                toast('Backup exportado')
              }}
            >
              Exportar
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
              Importar
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                const backup = parseBackup(await file.text())
                if (!confirm(`Substituir todos os dados pelo backup de ${shortDate(toISODate(new Date(backup.exportedAt)))}?`)) return
                setBusy(true)
                await importBackup(db, backup)
                toast('Backup importado')
              } catch (err) {
                alert((err as Error).message)
              } finally {
                setBusy(false)
              }
            }}
          />
        </Card>

        <SectionTitle>A seguir</SectionTitle>
        <div className="space-y-2">
          {ROADMAP.map(([phase, text]) => (
            <Card key={phase} className="flex gap-3">
              <span className="font-display text-lg font-extrabold uppercase text-brand-2">{phase}</span>
              <span className="text-sm text-white/80">{text}</span>
            </Card>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-mute">Coach HQ · António Mateus · uso privado</p>
      </div>
    </div>
  )
}
