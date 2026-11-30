import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from '@/app/store'

/** Render a component inside a fresh Redux store. */
export function renderWithStore(ui: ReactElement) {
  const store = makeStore()
  return { store, ...render(<Provider store={store}>{ui}</Provider>) }
}
