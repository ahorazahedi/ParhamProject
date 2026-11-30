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

const existing = { id: 5, first_name: 'Ada', phone_number: '1234567', created_at: '', updated_at: '' }

afterEach(() => vi.unstubAllGlobals())

async function fillNew(name = 'Ada', phone = '1234567') {
  await userEvent.type(screen.getByLabelText('First name'), name)
  await userEvent.type(screen.getByLabelText('Phone number'), phone)
}

describe('ContactFormPage submit states', () => {
  it('disables the button and shows Saving... while the request is pending', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    mockApi({
      'POST /api/contacts': async () => {
        await gate
        return jsonResponse(existing, 201)
      },
    })
    renderWithRouter(routes, '/contacts/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByRole('button', { name: 'Saving...' })).toBeDisabled()
    release()
    expect(await screen.findByText('list page')).toBeInTheDocument()
  })

  it('maps 422 errors for both fields', async () => {
    mockApi({
      'POST /api/contacts': () =>
        jsonResponse(
          {
            detail: [
              { loc: ['body', 'first_name'], msg: 'Bad name', type: 'x' },
              { loc: ['body', 'phone_number'], msg: 'Bad phone', type: 'x' },
            ],
          },
          422,
        ),
    })
    renderWithRouter(routes, '/contacts/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByText('Bad name')).toBeInTheDocument()
    expect(screen.getByText('Bad phone')).toBeInTheDocument()
    expect(screen.queryByText('Could not save the contact.')).not.toBeInTheDocument()
    expect(screen.getByLabelText('First name')).toHaveAttribute('aria-invalid', 'true')
  })

  it('clears the 422 field error when the user edits that field', async () => {
    mockApi({
      'POST /api/contacts': () =>
        jsonResponse({ detail: [{ loc: ['body', 'phone_number'], msg: 'Bad phone', type: 'x' }] }, 422),
    })
    renderWithRouter(routes, '/contacts/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    await screen.findByText('Bad phone')
    await userEvent.type(screen.getByLabelText('Phone number'), '8')
    expect(screen.queryByText('Bad phone')).not.toBeInTheDocument()
  })

  it('shows the general error for a 422 without field info', async () => {
    mockApi({ 'POST /api/contacts': () => jsonResponse({ detail: 'nope' }, 422) })
    renderWithRouter(routes, '/contacts/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the contact.')
  })

  it('shows the general error on network failure and keeps typed values', async () => {
    mockApi({
      'POST /api/contacts': () => {
        throw new TypeError('Failed to fetch')
      },
    })
    renderWithRouter(routes, '/contacts/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByText('Could not save the contact.')).toBeInTheDocument()
    expect(screen.getByLabelText('First name')).toHaveValue('Ada')
    expect(screen.getByRole('button', { name: 'Create contact' })).toBeEnabled()
  })

  it('can resubmit successfully after a server error', async () => {
    let n = 0
    mockApi({
      'POST /api/contacts': () =>
        ++n === 1 ? jsonResponse({ detail: 'boom' }, 500) : jsonResponse(existing, 201),
    })
    renderWithRouter(routes, '/contacts/new')
    await fillNew()
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    await screen.findByText('Could not save the contact.')
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(await screen.findByText('list page')).toBeInTheDocument()
  })

  it('does not call the API for invalid phone', async () => {
    const fetchMock = mockApi({})
    renderWithRouter(routes, '/contacts/new')
    await fillNew('Ada', 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Create contact' }))
    expect(screen.getByText(/7-15 digits/)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('ContactFormPage edit states', () => {
  it('shows the Edit heading and Save changes label', async () => {
    mockApi({ 'GET /api/contacts/5': () => jsonResponse(existing) })
    renderWithRouter(routes, '/contacts/5/edit')
    expect(screen.getByRole('heading', { name: 'Edit contact' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })

  it.each(['0', '-3', '1.5'])('treats id %s as not found without calling the API', async (id) => {
    const fetchMock = mockApi({})
    renderWithRouter(routes, `/contacts/${id}/edit`)
    expect(await screen.findByText('Contact not found.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('Back to contacts link navigates to the list', async () => {
    mockApi({ 'GET /api/contacts/9': () => jsonResponse({ detail: 'x' }, 404) })
    renderWithRouter(routes, '/contacts/9/edit')
    await userEvent.click(await screen.findByRole('link', { name: 'Back to contacts' }))
    expect(await screen.findByText('list page')).toBeInTheDocument()
  })

  it('shows load error with retry on 500, then the form', async () => {
    let n = 0
    mockApi({
      'GET /api/contacts/5': () => (++n === 1 ? jsonResponse({ detail: 'boom' }, 500) : jsonResponse(existing)),
    })
    renderWithRouter(routes, '/contacts/5/edit')
    expect(await screen.findByText('Could not load the contact.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByLabelText('First name')).toHaveValue('Ada')
  })

  it('maps a 422 on update to field errors and stays on page', async () => {
    mockApi({
      'GET /api/contacts/5': () => jsonResponse(existing),
      'PUT /api/contacts/5': () =>
        jsonResponse({ detail: [{ loc: ['body', 'first_name'], msg: 'Bad name', type: 'x' }] }, 422),
    })
    renderWithRouter(routes, '/contacts/5/edit')
    await screen.findByLabelText('First name')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Bad name')).toBeInTheDocument()
    expect(screen.queryByText('list page')).not.toBeInTheDocument()
  })

  it('shows a general error on update failure', async () => {
    mockApi({
      'GET /api/contacts/5': () => jsonResponse(existing),
      'PUT /api/contacts/5': () => jsonResponse({ detail: 'boom' }, 500),
    })
    renderWithRouter(routes, '/contacts/5/edit')
    await screen.findByLabelText('First name')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Could not save the contact.')).toBeInTheDocument()
  })

  it('shows not found when update hits a 404 server error as general error', async () => {
    mockApi({
      'GET /api/contacts/5': () => jsonResponse(existing),
      'PUT /api/contacts/5': () => jsonResponse({ detail: 'gone' }, 404),
    })
    renderWithRouter(routes, '/contacts/5/edit')
    await screen.findByLabelText('First name')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(screen.getByText('Could not save the contact.')).toBeInTheDocument())
  })

  it('cancel in edit mode returns to the list without PUT', async () => {
    const fetchMock = mockApi({ 'GET /api/contacts/5': () => jsonResponse(existing) })
    renderWithRouter(routes, '/contacts/5/edit')
    await screen.findByLabelText('First name')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText('list page')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some((c) => (c[0] as Request).method === 'PUT')).toBe(false)
  })
})
