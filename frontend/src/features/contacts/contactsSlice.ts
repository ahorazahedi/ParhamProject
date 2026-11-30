import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export const DEFAULT_PAGE_SIZE = 10

// UI state for the contacts list. Server data lives in RTK Query (./api.ts).
export type ContactsState = {
  search: string
  page: number
  pageSize: number
}

export const initialState: ContactsState = {
  search: '',
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
}

const contactsSlice = createSlice({
  name: 'contacts',
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      if (state.search !== action.payload) {
        state.search = action.payload
        state.page = 1
      }
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = Math.max(1, action.payload)
    },
  },
})

export const { setSearch, setPage } = contactsSlice.actions
export const contactsReducer = contactsSlice.reducer
