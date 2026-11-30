import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { makeStore } from '@/app/store'

/** Render routes at `path` inside a fresh Redux store and memory router. */
export function renderWithRouter(routes: RouteObject[], path: string) {
  const store = makeStore()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return { store, router, ...render(<Provider store={store}><RouterProvider router={router} /></Provider>) }
}
