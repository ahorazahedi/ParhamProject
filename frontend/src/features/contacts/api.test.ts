import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeStore } from '@/app/store'
import { contactsApi, errorStatus, fieldErrorsFromError } from './api'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function lastRequest(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls[fetchMock.mock.calls.length - 1][0] as Request
}

const contact = {
  id: 1,
  first_name: 'Ada',
  phone_number: '1234567',
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
}

afterEach(() => vi.unstubAllGlobals())

describe('contactsApi', () => {
  it('lists with search, page and page_size query params', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ items: [contact], total: 1, page: 2, page_size: 10 }))
    vi.stubGlobal('fetch', fetchMock)
    const store = makeStore()
    const res = await store.dispatch(
      contactsApi.endpoints.listContacts.initiate({ search: 'ad', page: 2, page_size: 10 }),
    )
    const req = lastRequest(fetchMock)
    expect(req.method).toBe('GET')
    const url = new URL(req.url)
    expect(url.pathname).toBe('/api/contacts')
    expect(url.searchParams.get('search')).toBe('ad')
    expect(url.searchParams.get('page')).toBe('2')
    expect(url.searchParams.get('page_size')).toBe('10')
    expect(res.data?.total).toBe(1)
  })

  it('omits empty search', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ items: [], total: 0, page: 1, page_size: 10 }))
    vi.stubGlobal('fetch', fetchMock)
    await makeStore().dispatch(
      contactsApi.endpoints.listContacts.initiate({ search: '', page: 1, page_size: 10 }),
    )
    expect(new URL(lastRequest(fetchMock).url).searchParams.has('search')).toBe(false)
  })

  it('gets one contact', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(contact))
    vi.stubGlobal('fetch', fetchMock)
    await makeStore().dispatch(contactsApi.endpoints.getContact.initiate(1))
    expect(new URL(lastRequest(fetchMock).url).pathname).toBe('/api/contacts/1')
  })

  it('creates with POST and JSON body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(contact, 201))
    vi.stubGlobal('fetch', fetchMock)
    await makeStore().dispatch(
      contactsApi.endpoints.createContact.initiate({ first_name: 'Ada', phone_number: '1234567' }),
    )
    const req = lastRequest(fetchMock)
    expect(req.method).toBe('POST')
    expect(await req.json()).toEqual({ first_name: 'Ada', phone_number: '1234567' })
  })

  it('updates with PUT', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(contact))
    vi.stubGlobal('fetch', fetchMock)
    await makeStore().dispatch(
      contactsApi.endpoints.updateContact.initiate({
        id: 1,
        body: { first_name: 'Ada', phone_number: '1234567' },
      }),
    )
    const req = lastRequest(fetchMock)
    expect(req.method).toBe('PUT')
    expect(new URL(req.url).pathname).toBe('/api/contacts/1')
  })

  it('deletes with DELETE and accepts 204', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    const res = await makeStore().dispatch(contactsApi.endpoints.deleteContact.initiate(1))
    expect(lastRequest(fetchMock).method).toBe('DELETE')
    expect(res.error).toBeUndefined()
  })

  it('exposes the HTTP status on errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'Not found' }, 404)))
    const res = await makeStore().dispatch(contactsApi.endpoints.getContact.initiate(9))
    expect(errorStatus(res.error)).toBe(404)
  })
})

describe('fieldErrorsFromError', () => {
  it('maps FastAPI 422 detail to field errors', () => {
    const error = {
      status: 422,
      data: {
        detail: [
          { loc: ['body', 'first_name'], msg: 'String should have at least 1 character' },
          { loc: ['body', 'phone_number'], msg: 'String should match pattern' },
        ],
      },
    }
    expect(fieldErrorsFromError(error)).toEqual({
      first_name: 'String should have at least 1 character',
      phone_number: 'String should match pattern',
    })
  })

  it('returns nothing for non-422 errors', () => {
    expect(fieldErrorsFromError({ status: 500, data: {} })).toEqual({})
    expect(fieldErrorsFromError(undefined)).toEqual({})
  })
})
