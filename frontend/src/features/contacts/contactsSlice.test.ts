import { describe, expect, it } from 'vitest'
import { contactsReducer, initialState, setPage, setSearch } from './contactsSlice'

describe('contactsSlice', () => {
  it('has defaults', () => {
    expect(contactsReducer(undefined, { type: 'init' })).toEqual({
      search: '',
      page: 1,
      pageSize: 10,
    })
  })

  it('setSearch resets page to 1', () => {
    const state = contactsReducer({ ...initialState, page: 4 }, setSearch('ada'))
    expect(state).toMatchObject({ search: 'ada', page: 1 })
  })

  it('setSearch with same value keeps the page', () => {
    const state = contactsReducer({ ...initialState, search: 'ada', page: 4 }, setSearch('ada'))
    expect(state.page).toBe(4)
  })

  it('setPage never goes below 1', () => {
    expect(contactsReducer(initialState, setPage(3)).page).toBe(3)
    expect(contactsReducer(initialState, setPage(0)).page).toBe(1)
  })
})
