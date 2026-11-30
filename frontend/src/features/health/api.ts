import { api } from '@/services/api'
import type { Health } from './types'

export const healthApi = api.injectEndpoints({
  endpoints: (build) => ({
    getHealth: build.query<Health, void>({
      query: () => '/health',
    }),
  }),
})

export const { useGetHealthQuery } = healthApi
