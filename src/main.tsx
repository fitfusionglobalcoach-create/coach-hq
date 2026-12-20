import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import './styles.css'
import { App } from './app/App'
import { db, openDatabase } from './db/db'
import { runSeeds } from './db/seed'
import { ToastProvider } from './components/toast'
import { DialogHost } from './components/dialog'
import { UpdatePrompt } from './components/UpdatePrompt'
import { startSync } from './sync/runner'
import { IS_ARTIFACT, withTimeout } from './platform/claude'

async function start() {
  const root = createRoot(document.getElementById('root')!)
  if (IS_ARTIFACT) root.render(<p className="p-6 text-mute">A carregar os teus dados…</p>)

  await openDatabase()
  await runSeeds(db)
  // Track edits (for sync) only after seeding, so seeds never count as changes.
  const firstSync = startSync()
  // In an artifact the local copy may be fresh: show the app once the saved
  // data has arrived (or after 12 s, with the sync status in Mais).
  if (IS_ARTIFACT) await withTimeout(firstSync, 12_000)
  else navigator.storage?.persist?.().catch(() => {})

  // Inside an artifact the address bar is not the app's: navigate in memory.
  const Router = IS_ARTIFACT ? MemoryRouter : BrowserRouter
  root.render(
    <StrictMode>
      <Router>
        <ToastProvider>
          <App />
          {!IS_ARTIFACT && <UpdatePrompt />}
          <DialogHost />
        </ToastProvider>
      </Router>
    </StrictMode>,
  )
}

start()
