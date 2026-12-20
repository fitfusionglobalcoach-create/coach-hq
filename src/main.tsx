import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './styles.css'
import { App } from './app/App'
import { db } from './db/db'
import { runSeeds } from './db/seed'
import { ToastProvider } from './components/toast'
import { UpdatePrompt } from './components/UpdatePrompt'
import { startSync } from './sync/runner'

async function start() {
  await runSeeds(db)
  // Track edits (for sync) only after seeding, so seeds never count as changes.
  void startSync()
  // Ask the browser not to evict local data (important on iOS).
  navigator.storage?.persist?.().catch(() => {})
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <ToastProvider>
          <App />
          <UpdatePrompt />
        </ToastProvider>
      </BrowserRouter>
    </StrictMode>,
  )
}

start()
