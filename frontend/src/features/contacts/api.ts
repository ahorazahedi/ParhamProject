import { api } from '@/services/api'
import type {
  Contact,
  ContactFieldErrors,
  ContactInput,
  ContactListParams,
  ContactListResponse,
} from './types'

export const contactsApi = api.injectEndpoints({
  endpoints: (build) => ({
    listContacts: build.query<ContactListResponse, ContactListParams>({
      query: ({ search, page, page_size }) => ({
        url: '/contacts',
        params: { ...(search ? { search } : {}), page, page_size },
      }),
      providesTags: ['Contact'],
    }),
    getContact: build.query<Contact, number>({
      query: (id) => `/contacts/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Contact', id }],
    }),
    createContact: build.mutation<Contact, ContactInput>({
      query: (body) => ({ url: '/contacts', method: 'POST', body }),
      invalidatesTags: ['Contact'],
    }),
    updateContact: build.mutation<Contact, { id: number; body: ContactInput }>({
      query: ({ id, body }) => ({ url: `/contacts/${id}`, method: 'PUT', body }),
      invalidatesTags: (_result, _error, { id }) => ['Contact', { type: 'Contact', id }],
    }),
    deleteContact: build.mutation<void, number>({
      query: (id) => ({ url: `/contacts/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Contact'],
    }),
  }),
})

export const {
  useListContactsQuery,
  useGetContactQuery,
  useCreateContactMutation,
  useUpdateContactMutation,
  useDeleteContactMutation,
} = contactsApi

/** HTTP status of an RTK Query error, or undefined for network/other errors. */
export function errorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status: unknown }).status
    return typeof status === 'number' ? status : undefined
  }
  return undefined
}

/**
 * Map a FastAPI 422 body (`detail: [{ loc: ['body', field], msg }]`) to field errors.
 * Returns an empty object when the error is not a field validation error.
 */
export function fieldErrorsFromError(error: unknown): ContactFieldErrors {
  const result: ContactFieldErrors = {}
  if (errorStatus(error) !== 422) return result
  const detail = (error as { data?: { detail?: unknown } }).data?.detail
  if (!Array.isArray(detail)) return result
  for (const item of detail as { loc?: unknown; msg?: unknown }[]) {
    const loc = item?.loc
    const field: unknown = Array.isArray(loc) ? loc[loc.length - 1] : undefined
    if ((field === 'first_name' || field === 'phone_number') && !result[field]) {
      result[field] = String(item.msg ?? 'Invalid value')
    }
  }
  return result
}
