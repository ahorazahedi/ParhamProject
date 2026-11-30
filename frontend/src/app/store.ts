import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { contactsReducer } from '@/features/contacts/contactsSlice'
import { api } from '@/services/api'

// Register feature slice reducers here, next to the RTK Query reducer.
const rootReducer = combineReducers({
  [api.reducerPath]: api.reducer,
  contacts: contactsReducer,
})

export type RootState = ReturnType<typeof rootReducer>

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
    preloadedState,
  })
}

export const store = makeStore()

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
