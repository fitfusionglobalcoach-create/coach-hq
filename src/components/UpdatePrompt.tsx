import { useRegisterSW } from 'virtual:pwa-register/react'

/** Shows a bar when a new version of the app has been downloaded. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Look for a new version every hour while the app is open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
  if (!needRefresh) return null
  return (
    <div className="fixed inset-x-0 top-0 z-[70] flex justify-center px-3 pt-[max(env(safe-area-inset-top),12px)]">
      <div className="flex w-full max-w-lg items-center gap-3 rounded-2xl border border-brand/50 bg-panel px-4 py-2 shadow-lg">
        <span className="flex-1 text-sm">Nova versão da app disponível.</span>
        <button type="button" className="min-h-11 px-2 text-sm text-mute" onClick={() => setNeedRefresh(false)}>
          Depois
        </button>
        <button
          type="button"
          className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold"
          onClick={() => void updateServiceWorker(true)}
        >
          Atualizar
        </button>
      </div>
    </div>
  )
}
