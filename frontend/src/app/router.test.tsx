import { render, screen } from '@testing-library/react'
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

afterEach(() => vi.unstubAllGlobals())

describe('routes', () => {
  const api = {
    'GET /api/health': () => jsonResponse({ status: 'ok', database: 'ok' }),
    'GET /api/contacts': () => jsonResponse({ items: [], total: 0, page: 1, page_size: 10 }),
  }

  it('redirects / to /contacts', async () => {
    mockApi(api)
    const router = renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Contacts' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/contacts')
  })

  it('renders the create form at /contacts/new', () => {
    mockApi(api)
    renderAt('/contacts/new')
    expect(screen.getByRole('heading', { name: 'New contact' })).toBeInTheDocument()
  })

  it('renders NotFound for unknown paths', () => {
    mockApi(api)
    renderAt('/nope')
    expect(screen.getByText('Page not found')).toBeInTheDocument()
  })
})
