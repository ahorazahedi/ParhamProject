import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockApi } from '@/test/mockApi'
import { renderWithRouter } from '@/test/renderWithRouter'
import { ContactFormPage } from './ContactFormPage'

const routes = [
  { path: '/contacts', element: <p>list page</p> },
  { path: '/contacts/new', element: <ContactFormPage /> },
  { path: '/contacts/:id/edit', element: <ContactFormPage /> },
]

const existing = {
  id: 5,
  first_name: 'Ada',
  phone_number: '1234567',
  created_at: '',
  updated_at: '',
}

afterEach(() => vi.unstubAllGlobals())

describe('ContactFormPage create mode', () => {
  it('validates client side without calling the API', async () => {
    const fetchMock = mockApi({})
    renderWithRouter(routes, '/contacts/new')
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(screen.getByText('First name is required')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts trimmed values and navigates to the list', async () => {
    const fetchMock = mockApi({ 'POST /api/contacts': () => jsonResponse(existing, 201) })
    renderWithRouter(routes, '/contacts/new')
    await userEvent.type(screen.getByLabelText('First name'), ' Ada ')
    await userEvent.type(screen.getByLabelText('Phone number'), '1234567')
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByText('list page')).toBeInTheDocument()
    const req = fetchMock.mock.calls[0][0] as Request
    expect(req.method).toBe('POST')
    expect(await req.json()).toEqual({ first_name: 'Ada', phone_number: '1234567' })
  })

  it('maps a 422 response to field errors and stays on the page', async () => {
    mockApi({
      'POST /api/contacts': () =>
        jsonResponse(
          { detail: [{ loc: ['body', 'phone_number'], msg: 'Server rejects phone', type: 'x' }] },
          422,
        ),
    })
    renderWithRouter(routes, '/contacts/new')
    await userEvent.type(screen.getByLabelText('First name'), 'Ada')
    await userEvent.type(screen.getByLabelText('Phone number'), '1234567')
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByText('Server rejects phone')).toBeInTheDocument()
    expect(screen.queryByText('list page')).not.toBeInTheDocument()
  })

  it('shows a general error on server failure', async () => {
    mockApi({ 'POST /api/contacts': () => jsonResponse({ detail: 'boom' }, 500) })
    renderWithRouter(routes, '/contacts/new')
    await userEvent.type(screen.getByLabelText('First name'), 'Ada')
    await userEvent.type(screen.getByLabelText('Phone number'), '1234567')
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByText('Could not save the contact.')).toBeInTheDocument()
  })

  it('cancel returns to the list', async () => {
    mockApi({})
    renderWithRouter(routes, '/contacts/new')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText('list page')).toBeInTheDocument()
  })
})

describe('ContactFormPage edit mode', () => {
  it('loads, prefills and PUTs changes', async () => {
    const fetchMock = mockApi({
      'GET /api/contacts/5': () => jsonResponse(existing),
      'PUT /api/contacts/5': () => jsonResponse({ ...existing, first_name: 'Adam' }),
    })
    renderWithRouter(routes, '/contacts/5/edit')
    expect(screen.getByText('Loading contact...')).toBeInTheDocument()
    const name = await screen.findByLabelText('First name')
    expect(name).toHaveValue('Ada')
    expect(screen.getByLabelText('Phone number')).toHaveValue('1234567')
    await userEvent.clear(name)
    await userEvent.type(name, 'Adam')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('list page')).toBeInTheDocument()
    const put = fetchMock.mock.calls
      .map((c) => c[0] as Request)
      .find((r) => r.method === 'PUT')!
    expect(await put.json()).toEqual({ first_name: 'Adam', phone_number: '1234567' })
  })

  it('shows not found on 404', async () => {
    mockApi({ 'GET /api/contacts/9': () => jsonResponse({ detail: 'Contact not found' }, 404) })
    renderWithRouter(routes, '/contacts/9/edit')
    expect(await screen.findByText('Contact not found.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('link', { name: 'Back to contacts' })).toBeVisible())
  })

  it('shows not found for a non-numeric id without calling the API', async () => {
    const fetchMock = mockApi({})
    renderWithRouter(routes, '/contacts/abc/edit')
    expect(await screen.findByText('Contact not found.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
