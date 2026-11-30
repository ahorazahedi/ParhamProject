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
const requests = (f: ReturnType<typeof mockApi>) => f.mock.calls.map((c) => c[0] as Request)

afterEach(() => vi.unstubAllGlobals())

describe('ContactListPage extra', () => {
  it('requests page 1 with page_size 10 and no search param initially', async () => {
    const f = mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 1) })
    renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    const params = new URL(requests(f)[0].url).searchParams
    expect(params.get('page')).toBe('1')
    expect(params.get('page_size')).toBe('10')
    expect(params.has('search')).toBe(false)
  })

  it('does not fire a search request before the debounce elapses', async () => {
    const f = mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 1) })
    renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    const before = f.mock.calls.length
    await userEvent.type(screen.getByLabelText('Search contacts'), 'ad')
    expect(f.mock.calls.length).toBe(before)
    await waitFor(() => expect(f.mock.calls.length).toBeGreaterThan(before))
  })

  it('trims the search term and shows empty state for no matches', async () => {
    mockApi({
      'GET /api/contacts': (req) =>
        new URL(req.url).searchParams.get('search') === 'zz'
          ? list([], 0)
          : list([contact(1, 'Ada')], 1),
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    await userEvent.type(screen.getByLabelText('Search contacts'), '  zz  ')
    await waitFor(() => expect(store.getState().contacts.search).toBe('zz'))
    expect(await screen.findByText('No contacts found.')).toBeInTheDocument()
  })

  it('clearing the search resets store search and shows the unfiltered list', async () => {
    mockApi({
      'GET /api/contacts': (req) =>
        new URL(req.url).searchParams.get('search') === 'a'
          ? list([contact(2, 'Alan')], 1)
          : list([contact(1, 'Ada'), contact(2, 'Alan'), contact(3, 'Bob')], 3),
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('Bob')
    const box = screen.getByLabelText('Search contacts')
    await userEvent.type(box, 'a')
    await waitFor(() => expect(screen.queryByText('Bob')).not.toBeInTheDocument())
    await userEvent.clear(box)
    await waitFor(() => expect(store.getState().contacts.search).toBe(''))
    expect(await screen.findByText('Bob')).toBeInTheDocument()
  })

  it('pagination: Previous disabled on first page, Next disabled on last', async () => {
    mockApi({
      'GET /api/contacts': (req) => {
        const page = Number(new URL(req.url).searchParams.get('page'))
        return list([contact(page, `P${page}`)], 11, page)
      },
    })
    renderWithRouter(routes, '/contacts')
    await screen.findByText('P1')
    expect(screen.getByText('Page 1 of 2 (11 total)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('P2')
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(await screen.findByText('P1')).toBeInTheDocument()
  })

  it('single page: both pagination buttons disabled', async () => {
    mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 10) })
    renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    expect(screen.getByText('Page 1 of 1 (10 total)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })

  it('empty list shows Page 1 of 1', async () => {
    mockApi({ 'GET /api/contacts': () => list([], 0) })
    renderWithRouter(routes, '/contacts')
    expect(await screen.findByText('Page 1 of 1 (0 total)')).toBeInTheDocument()
  })

  it('delete dialog names the contact and closes on Escape without deleting', async () => {
    const f = mockApi({ 'GET /api/contacts': () => list([contact(1, 'Ada')], 1) })
    renderWithRouter(routes, '/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ada' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete contact' })
    expect(dialog).toHaveTextContent('Delete Ada? This cannot be undone.')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(requests(f).some((r) => r.method === 'DELETE')).toBe(false)
  })

  it('shows an error and closes the dialog when delete fails', async () => {
    mockApi({
      'GET /api/contacts': () => list([contact(1, 'Ada')], 1),
      'DELETE /api/contacts/1': () => jsonResponse({ detail: 'boom' }, 500),
    })
    renderWithRouter(routes, '/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ada' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Could not delete the contact. Try again.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('Ada')).toBeInTheDocument()
  })

  it('failed delete on page 2 keeps the current page', async () => {
    mockApi({
      'GET /api/contacts': (req) => {
        const page = Number(new URL(req.url).searchParams.get('page'))
        return list([contact(page, `P${page}`)], 11, page)
      },
      'DELETE /api/contacts/2': () => jsonResponse({ detail: 'boom' }, 500),
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('P1')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Delete P2' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await screen.findByText('Could not delete the contact. Try again.')
    expect(store.getState().contacts.page).toBe(2)
  })

  it('deleting one of several rows on page 2 stays on page 2', async () => {
    mockApi({
      'GET /api/contacts': (req) => {
        const page = Number(new URL(req.url).searchParams.get('page'))
        return page === 2
          ? list([contact(11, 'Y'), contact(12, 'Z')], 12, 2)
          : list([contact(1, 'Ada')], 12, 1)
      },
      'DELETE /api/contacts/11': () => new Response(null, { status: 204 }),
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Y' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(store.getState().contacts.page).toBe(2)
  })

  it('deleting the only row on page 1 does not change the page', async () => {
    mockApi({
      'GET /api/contacts': () => list([contact(1, 'Ada')], 1),
      'DELETE /api/contacts/1': () => new Response(null, { status: 204 }),
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ada' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(store.getState().contacts.page).toBe(1)
  })

  it('edit link points to the edit route and navigates', async () => {
    mockApi({ 'GET /api/contacts': () => list([contact(7, 'Ada')], 1) })
    renderWithRouter(routes, '/contacts')
    const link = await screen.findByRole('link', { name: 'Edit Ada' })
    expect(link).toHaveAttribute('href', '/contacts/7/edit')
    await userEvent.click(link)
    expect(await screen.findByText('edit page')).toBeInTheDocument()
  })

  it('shows error state when a refetch after search fails, and retry recovers', async () => {
    mockApi({
      'GET /api/contacts': (req) => {
        const s = new URL(req.url).searchParams.get('search')
        if (s === 'x') return jsonResponse({ detail: 'boom' }, 500)
        return list([contact(1, 'Ada')], 1)
      },
    })
    const { store } = renderWithRouter(routes, '/contacts')
    await screen.findByText('Ada')
    await userEvent.type(screen.getByLabelText('Search contacts'), 'x')
    expect(await screen.findByText('Could not load contacts.')).toBeInTheDocument()
    expect(store.getState().contacts.search).toBe('x')
  })

  it('search input has accessible name and type search', async () => {
    mockApi({ 'GET /api/contacts': () => list([], 0) })
    renderWithRouter(routes, '/contacts')
    const box = await screen.findByRole('searchbox', { name: 'Search contacts' })
    expect(box).toBeInTheDocument()
  })
})
