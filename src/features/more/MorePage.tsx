import { useRef, useState } from 'react'
import { askConfirm, showAlert } from '../../components/dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { downloadJSON, exportBackup, importBackup, parseBackup } from '../../db/backup'
import { toISODate, shortDate } from '../../domain/dates'
import { Button, Card, PageHeader, SectionTitle } from '../../components/ui'
import { useToast } from '../../components/toast'
import { SyncCard } from './SyncCard'
import { claudeUse, IS_ARTIFACT } from '../../platform/claude'

const READY: [string, string][] = [
  ['TrainingPeaks', 'Link por atleta na ficha'],
  ['WhatsApp', 'Mensagens abrem no wa.me com o texto pronto'],
  ['Strava', 'Por ligar: importar FTP e treinos'],
  ['Google Calendar', 'Por ligar: chamadas de quarta e gravações'],
]

async function saveFile(data: unknown, filename: string): Promise<boolean> {
  if (!IS_ARTIFACT) {
    downloadJSON(data, filename)
    return true
  }
  const downloads = await claudeUse()?.('downloads')
  if (!downloads) throw new Error('Este ecrã não permite descarregar ficheiros.')
  await downloads.save({ filename, data: JSON.stringify(data, null, 2) })
  return true
}

const standalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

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
        <SectionTitle>Sincronização</SectionTitle>
        <SyncCard />

        <SectionTitle>Backup</SectionTitle>
        <Card>
          <p className="text-sm text-white/85">
            {IS_ARTIFACT ? 'Uma cópia extra fora do Claude, por segurança.' : 'Os dados ficam guardados neste telemóvel.'} Exporta um backup todas as semanas (guarda no iCloud/Drive).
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
                try {
                  const data = await exportBackup(db)
                  await saveFile(data, `coach-hq-${toISODate()}.json`)
                  toast('Backup exportado')
                } catch (err) {
                  void showAlert((err as Error).message)
                } finally {
                  setBusy(false)
                }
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
                if (!(await askConfirm(`Substituir todos os dados pelo backup de ${shortDate(toISODate(new Date(backup.exportedAt)))}?`, 'Substituir'))) return
                setBusy(true)
                await importBackup(db, backup)
                toast('Backup importado')
              } catch (err) {
                void showAlert((err as Error).message)
              } finally {
                setBusy(false)
              }
            }}
          />
        </Card>

        {!IS_ARTIFACT && !standalone() && (
          <>
            <SectionTitle>Instalar</SectionTitle>
            <Card>
              <p className="text-sm text-white/85">
                No iPhone: Safari → botão Partilhar → <span className="font-semibold">Adicionar ao ecrã principal</span>.
                A app abre em ecrã inteiro e funciona sem rede.
              </p>
            </Card>
          </>
        )}

        <SectionTitle>Integrações</SectionTitle>
        <Card className="divide-y divide-line !py-1">
          {READY.map(([name, text]) => (
            <div key={name} className="flex items-center justify-between gap-3 py-3">
              <span className="font-semibold">{name}</span>
              <span className="text-right text-sm text-mute">{text}</span>
            </div>
          ))}
        </Card>

        {!IS_ARTIFACT && (
        <a
          href="/sair"
          className="mt-6 flex min-h-11 items-center justify-center rounded-xl border border-line text-[15px] font-semibold text-mute active:bg-panel-2"
        >
          Fechar sessão neste aparelho
        </a>
        )}
        <p className="mt-8 text-center text-xs text-mute">Coach HQ · António Mateus · uso privado</p>
      </div>
    </div>
  )
}
