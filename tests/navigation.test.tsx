import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { App } from '../src/app/App'
import { ToastProvider } from '../src/components/toast'
import { db } from '../src/db/db'
import { runSeeds } from '../src/db/seed'

// Chromium's window.scrollTo can return a Promise; effects must not return it.
beforeAll(() => {
  window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo
})

it('saves a lead from the form and lands on its page without crashing', async () => {
  await runSeeds(db)
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/leads/l-bruno/editar']}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </MemoryRouter>,
  )
  await user.click(await screen.findByRole('button', { name: 'Guardar' }))
  await waitFor(() => expect(screen.getByRole('link', { name: 'Editar' })).toBeInTheDocument())
  expect(screen.getByRole('heading', { name: 'Bruno P.' })).toBeInTheDocument()
})
