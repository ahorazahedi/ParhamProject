import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithStore } from '@/test/renderWithStore'
import { ApiStatusBadge } from './ApiStatusBadge'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('ApiStatusBadge', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows online when the health check succeeds', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ status: 'ok', database: 'ok' })))
    renderWithStore(<ApiStatusBadge />)
    expect(await screen.findByText('API: online')).toBeInTheDocument()
  })

  it('shows offline when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')))
    renderWithStore(<ApiStatusBadge />)
    expect(await screen.findByText('API: offline')).toBeInTheDocument()
  })
})
