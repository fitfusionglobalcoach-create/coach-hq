import { useEffect, useRef, useSyncExternalStore } from 'react'

/**
 * In-app replacements for confirm() and alert(), which embedded frames
 * (such as a Claude artifact) refuse. Both return promises.
 */
interface Pending {
  message: string
  confirm: boolean
  okLabel: string
  resolve: (ok: boolean) => void
}

let current: Pending | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((fn) => fn())

function open(message: string, confirm: boolean, okLabel: string): Promise<boolean> {
  current?.resolve(false)
  return new Promise((resolve) => {
    current = { message, confirm, okLabel, resolve }
    emit()
  })
}

export const askConfirm = (message: string, okLabel = 'Apagar') => open(message, true, okLabel)
export const showAlert = (message: string) => open(message, false, 'OK').then(() => undefined)

function close(ok: boolean) {
  const p = current
  current = null
  emit()
  p?.resolve(ok)
}

export function DialogHost() {
  const d = useSyncExternalStore(
    (fn) => {
      subs.add(fn)
      return () => {
        subs.delete(fn)
      }
    },
    () => current,
  )
  const okRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!d) return
    okRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [d])
  if (!d) return null
  const danger = d.confirm && d.okLabel === 'Apagar'
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={() => close(false)}>
      <div
        role={d.confirm ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-label={d.message}
        className="pb-safe w-full max-w-sm rounded-2xl border border-line bg-panel p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="whitespace-pre-line text-[15px]">{d.message}</p>
        <div className={`mt-4 grid gap-2 ${d.confirm ? 'grid-cols-2' : ''}`}>
          {d.confirm && (
            <button type="button" className="min-h-11 rounded-xl bg-panel-2 font-semibold" onClick={() => close(false)}>
              Cancelar
            </button>
          )}
          <button
            ref={okRef}
            type="button"
            className={`min-h-11 rounded-xl font-semibold ${danger ? 'border border-bad/50 text-bad' : 'bg-brand text-white'}`}
            onClick={() => close(true)}
          >
            {d.okLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
