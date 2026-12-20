import { useState } from 'react'
import { showAlert } from '../../components/dialog'
import { Button, Card, Field, inputClass } from '../../components/ui'
import { useToast } from '../../components/toast'
import { keepCopy, sendCode, signOut, syncNow, useSync, verifyCode } from '../../sync/runner'

function when(iso: string | null): string {
  if (!iso) return 'nunca'
  const d = new Date(iso)
  return d.toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function SyncCard() {
  const s = useSync()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  if (s.backend === 'claude') {
    return (
      <Card>
        <p className="text-sm text-white/85">
          {s.connected ? 'Os dados ficam guardados no teu Claude, privados, e passam entre aparelhos sozinhos.' : 'A ligar ao Claude…'}
        </p>
        <p className="mt-1 text-sm text-mute">
          {s.busy ? 'A guardar…' : `Última sincronização: ${when(s.lastSyncAt)}`}
          {s.pending && !s.busy && ' · alterações por guardar'}
        </p>
        {s.error && <p className="mt-2 text-sm text-bad">{s.error}</p>}
        {s.conflict && <Conflict busy={s.busy} />}
        {s.connected && (
          <Button variant="outline" className="mt-3 w-full" disabled={s.busy} onClick={() => void syncNow()}>
            Sincronizar agora
          </Button>
        )}
      </Card>
    )
  }

  if (!s.backend) {
    return (
      <Card>
        <p className="text-sm text-white/85">Sincronização desligada: os dados vivem só neste aparelho.</p>
        <p className="mt-2 text-sm text-mute">
          Para usar no telemóvel e no computador, cria o projeto Supabase (passos no README) e volta a publicar.
        </p>
      </Card>
    )
  }
  if (!s.ready) return <Card><p className="text-sm text-mute">A ligar…</p></Card>

  if (!s.connected) {
    const act = async (fn: () => Promise<void>, ok: string) => {
      setBusy(true)
      try {
        await fn()
        toast(ok)
      } catch (e) {
        void showAlert((e as Error).message)
      } finally {
        setBusy(false)
      }
    }
    return (
      <Card>
        <p className="text-sm text-white/85">Entra para sincronizar os dados entre aparelhos.</p>
        <div className="mt-3 space-y-3">
          <Field label="Email">
            <input
              className={inputClass}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
            />
          </Field>
          {sent && (
            <Field label="Código do email">
              <input
                className={inputClass}
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={sent ? 'outline' : 'primary'}
              disabled={busy || !email.includes('@')}
              onClick={() => act(async () => { await sendCode(email); setSent(true) }, 'Código enviado')}
            >
              {sent ? 'Reenviar' : 'Enviar código'}
            </Button>
            {sent && (
              <Button variant="primary" disabled={busy || code.length < 6} onClick={() => act(() => verifyCode(email, code), 'Sessão iniciada')}>
                Entrar
              </Button>
            )}
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <p className="text-sm text-white/85">
        Ligado como <span className="font-semibold">{s.email}</span>
      </p>
      <p className="mt-1 text-sm text-mute">
        {s.busy ? 'A sincronizar…' : `Última sincronização: ${when(s.lastSyncAt)}`}
        {s.pending && !s.busy && ' · alterações por enviar'}
      </p>
      {s.error && <p className="mt-2 text-sm text-bad">Erro: {s.error}</p>}
      {s.conflict && <Conflict busy={s.busy} />}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="primary" disabled={s.busy} onClick={() => void syncNow()}>
          Sincronizar
        </Button>
        <Button variant="outline" onClick={() => void signOut()}>
          Sair
        </Button>
      </div>
    </Card>
  )
}

function Conflict({ busy }: { busy: boolean }) {
  return (
    <div className="mt-3 rounded-xl border border-warn/50 bg-warn/10 p-3">
      <p className="text-sm">Este aparelho e a nuvem foram alterados ao mesmo tempo. Qual das cópias fica? A outra é substituída.</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="outline" disabled={busy} onClick={() => void keepCopy('device')}>
          Este aparelho
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => void keepCopy('cloud')}>
          A nuvem
        </Button>
      </div>
    </div>
  )
}
