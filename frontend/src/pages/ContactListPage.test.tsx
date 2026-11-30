import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockApi } from '@/test/mockApi'
import { renderWithRouter } from '@/test/renderWithRouter'
import { ContactListPage } from './ContactListPage'

const routes = [
  { path: '/contacts', element: <ContactListPage /> },
  { path: '/contacts/new', element: <p>new page</p> },
  { path: '/contacts/:id/edit', element: <p>edit page</p> },
]

function contact(id: number, name: string) {
  return { id, first_name: name, phone_number: '1234567', created_at: '', updated_at: '' }
}

function list(items: unknown[], total: number, page = 1) {
  return jsonResponse({ items, total, page, page_size: 10 })
}

afterEach(() => vi.unstubAllGlobals())

describe('ContactListPage', () => {
  it('shows loading then rows', async () => {
    mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 1) })
    renderWithRouter(routes, '/contacts')
    expect(screen.getByText('Loading contacts...')).toBeInTheDocument()
    expect(await screen.findByText('Ada')).toBeInTheDocument()
  })

  it('shows empty state', async () => {
    mockApi({ 'GET /api/contacts': () => list([], 0) })
    renderWithRouter(routes, '/contacts')
    expect(await screen.findByText('No contacts found.')).toBeInTheDocument()
  })

  it('shows error with retry', async () => {
    let calls = 0
    mockApi({
      'GET /api/contacts': () =>
        ++calls === 1 ? jsonResponse({ detail: 'boom' }, 500) : list([contact(1, 'Ada')], 1),
    })
    renderWithRouter(routes, '/contacts')
    expect(await screen.findByText('Could not load contacts.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Ada')).toBeInTheDocument()
  })

  it('navigates to the new contact page', async () => {
    mockApi({ 'GET /api/contacts': () => list([], 0) })
    renderWithRouter(routes, '/contacts')
    await userEvent.click(await screen.findByRole('link', { name: 'New contact' }))
    expect(await screen.findByText('new page')).toBeInTheDocument()
  })

  it('searches after debounce and resets to page 1', async () => {
    const fetchMock = mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 25) })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(store.getState().contacts.page).toBe(2))
    await userEvent.type(screen.getByLabelText('Search contacts'), 'ad')
    await waitFor(() => expect(store.getState().contacts.search).toBe('ad'))
    expect(store.getState().contacts.page).toBe(1)
    await waitFor(() => {
      const last = fetchMock.mock.calls.at(-1)![0] as Request
      expect(new URL(last.url).searchParams.get('search')).toBe('ad')
    })
  })

  it('deletes after confirm and refetches', async () => {
    let items = [contact(1, 'Ada'), contact(2, 'Bob')]
    const fetchMock = mockApi({
      'GET /api/contacts': () => list(items, items.length),
      'DELETE /api/contacts/1': () => {
        items = items.filter((c) => c.id !== 1)
        return new Response(null, { status: 204 })
      },
    })
    renderWithRouter(routes, '/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ada' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByText('Ada')).not.toBeInTheDocument())
    expect(screen.getByText('Bob')).toBeInTheDocument()
    const methods = fetchMock.mock.calls.map((c) => (c[0] as Request).method)
    expect(methods).toContain('DELETE')
  })

  it('does not delete when cancelled', async () => {
    const fetchMock = mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 1) })
    renderWithRouter(routes, '/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ada' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(fetchMock.mock.calls.some((c) => (c[0] as Request).method === 'DELETE')).toBe(false)
  })

  it('goes to previous page after deleting the last row of a page > 1', async () => {
    let deleted = false
    mockApi({
      'GET /api/contacts': (req) => {
        const page = Number(new URL(req.url).searchParams.get('page'))
        if (page === 2) return list(deleted ? [] : [contact(11, 'Zed')], deleted ? 10 : 11, 2)
        return list([contact(1, 'Ada')], deleted ? 10 : 11, 1)
      },
      'DELETE /api/contacts/11': () => {
        deleted = true
        return new Response(null, { status: 204 })
      },
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Zed' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(store.getState().contacts.page).toBe(1))
    expect(await screen.findByText('Ada')).toBeInTheDocument()
  })
})
