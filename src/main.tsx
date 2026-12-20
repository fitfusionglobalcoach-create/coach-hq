import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './styles.css'
import { App } from './app/App'
import { db } from './db/db'
import { seedIfEmpty } from './db/seed'
import { ToastProvider } from './components/toast'

async function start() {
  await seedIfEmpty(db)
  // Ask the browser not to evict local data (important on iOS).
  navigator.storage?.persist?.().catch(() => {})
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </StrictMode>,
  )
}

start()
