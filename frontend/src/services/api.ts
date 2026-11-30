import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

/**
 * Single RTK Query API for the backend. Features add their endpoints with
 * `api.injectEndpoints(...)` in `src/features/<feature>/api.ts`.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: `${API_URL}/api` }),
  tagTypes: ['Contact'],
  endpoints: () => ({}),
})
