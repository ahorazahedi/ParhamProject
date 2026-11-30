import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeStore } from '@/app/store'
import { jsonResponse, mockApi } from '@/test/mockApi'
import { routes } from './router'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <Provider store={makeStore()}>
      <RouterProvider router={router} />
    </Provider>,
  )
  return router
}

const existing = { id: 5, first_name: 'Ada', phone_number: '1234567', created_at: '', updated_at: '' }
const api = {
  'GET /api/health': () => jsonResponse({ status: 'ok', database: 'ok' }),
  'GET /api/contacts': () =>
    jsonResponse({ items: [existing], total: 1, page: 1, page_size: 10 }),
  'GET /api/contacts/5': () => jsonResponse(existing),
  'GET /api/contacts/9': () => jsonResponse({ detail: 'nf' }, 404),
}

afterEach(() => vi.unstubAllGlobals())

describe('routes (integration)', () => {
  it('renders the edit form at /contacts/:id/edit', async () => {
    mockApi(api)
    renderAt('/contacts/5/edit')
    expect(screen.getByRole('heading', { name: 'Edit contact' })).toBeInTheDocument()
    expect(await screen.findByLabelText('First name')).toHaveValue('Ada')
  })

  it('shows not found message for missing contact inside the layout', async () => {
    mockApi(api)
    renderAt('/contacts/9/edit')
    expect(await screen.findByText('Contact not found.')).toBeInTheDocument()
  })

  it('renders NotFound for unknown nested paths and links back', async () => {
    mockApi(api)
    const router = renderAt('/contacts/5/unknown/deep')
    expect(screen.getByText('Page not found')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Go to contacts' }))
    expect(await screen.findByRole('heading', { name: 'Contacts' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/contacts')
  })

  it('redirect replaces history so back does not return to /', async () => {
    mockApi(api)
    const router = renderAt('/')
    await screen.findByRole('heading', { name: 'Contacts' })
    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('navigates list -> new -> cancel -> list', async () => {
    mockApi(api)
    const router = renderAt('/contacts')
    await userEvent.click(await screen.findByRole('link', { name: 'New contact' }))
    expect(router.state.location.pathname).toBe('/contacts/new')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByRole('heading', { name: 'Contacts' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/contacts')
  })

  it('navigates list -> edit via row link', async () => {
    mockApi(api)
    const router = renderAt('/contacts')
    await userEvent.click(await screen.findByRole('link', { name: 'Edit Ada' }))
    expect(router.state.location.pathname).toBe('/contacts/5/edit')
    expect(await screen.findByLabelText('First name')).toHaveValue('Ada')
  })
})
