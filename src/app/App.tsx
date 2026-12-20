import { NavLink, Route, Routes, useLocation } from 'react-router'
import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { dueLeads } from '../domain/leads'
import { useToday } from './hooks'
import { TodayPage } from '../features/today/TodayPage'
import { LeadsPage } from '../features/leads/LeadsPage'
import { LeadDetailPage } from '../features/leads/LeadDetailPage'
import { LeadFormPage } from '../features/leads/LeadFormPage'
import { MessagesPage } from '../features/messages/MessagesPage'
import { MorePage } from '../features/more/MorePage'
import { ContentPage } from '../features/content/ContentPage'
import { AthletesPage } from '../features/athletes/AthletesPage'
import { AthleteDetailPage } from '../features/athletes/AthleteDetailPage'
import { AthleteFormPage } from '../features/athletes/AthleteFormPage'
import { ProductsPage } from '../features/products/ProductsPage'
import { FinancePage } from '../features/finance/FinancePage'
import { Project25Page } from '../features/project25/Project25Page'
import { FixesPage } from '../features/fixes/FixesPage'

const TABS = [
  { to: '/', label: 'Hoje', icon: '◉', end: true },
  { to: '/leads', label: 'Leads', icon: '◆', end: false },
  { to: '/conteudo', label: 'Conteúdo', icon: '▶', end: false },
  { to: '/atletas', label: 'Atletas', icon: '⚡', end: false },
  { to: '/mais', label: 'Mais', icon: '≡', end: false },
]

function TabBar() {
  const today = useToday()
  const due = useLiveQuery(async () => dueLeads(await db.leads.toArray(), today).length, [today], 0)
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/95 backdrop-blur" aria-label="Principal">
      <div className="mx-auto flex max-w-lg">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                isActive ? 'text-brand-2' : 'text-mute'
              }`
            }
          >
            <span className="text-lg leading-none" aria-hidden>
              {t.icon}
            </span>
            {t.label}
            {t.to === '/leads' && due > 0 && (
              <span className="absolute right-[22%] top-1.5 min-w-5 rounded-full bg-bad px-1.5 text-center text-[11px] leading-5 text-white">
                {due}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function App() {
  return (
    <div className="mx-auto min-h-screen max-w-lg pb-24">
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/leads/novo" element={<LeadFormPage />} />
        <Route path="/leads/:id" element={<LeadDetailPage />} />
        <Route path="/leads/:id/editar" element={<LeadFormPage />} />
        <Route path="/mensagens" element={<MessagesPage />} />
        <Route path="/conteudo" element={<ContentPage />} />
        <Route path="/atletas" element={<AthletesPage />} />
        <Route path="/atletas/novo" element={<AthleteFormPage />} />
        <Route path="/atletas/:id" element={<AthleteDetailPage />} />
        <Route path="/atletas/:id/editar" element={<AthleteFormPage />} />
        <Route path="/mais" element={<MorePage />} />
        <Route path="/produtos" element={<ProductsPage />} />
        <Route path="/financas" element={<FinancePage />} />
        <Route path="/project25" element={<Project25Page />} />
        <Route path="/correcoes" element={<FixesPage />} />
        <Route path="*" element={<TodayPage />} />
      </Routes>
      <TabBar />
    </div>
  )
}
