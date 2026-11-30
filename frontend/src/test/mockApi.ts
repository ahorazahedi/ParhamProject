import { vi } from 'vitest'

type Handler = (req: Request) => Response | Promise<Response>

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Stub global fetch. Keys are "METHOD /api/path"; query string is ignored for matching. */
export function mockApi(handlers: Record<string, Handler>) {
  const fetchMock = vi.fn(async (req: Request) => {
    const key = `${req.method} ${new URL(req.url).pathname}`
    const handler = handlers[key]
    if (!handler) return jsonResponse({ detail: `unmocked ${key}` }, 500)
    return handler(req)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
