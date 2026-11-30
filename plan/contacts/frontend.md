# Frontend plan

All under `frontend/`. Function components + hooks only. Tests next to component (`*.test.tsx`). Imports via `@` alias. API base URL from `VITE_API_URL` only.

## New dependency

- `react-router` (v7, `createBrowserRouter` + `RouterProvider`).

## Routes

| Path | Page |
|------|------|
| `/` | redirect to `/contacts` |
| `/contacts` | `ContactListPage` |
| `/contacts/new` | `ContactFormPage` (create mode) |
| `/contacts/:id/edit` | `ContactFormPage` (edit mode) |
| `*` | simple NotFound page |

## Files

| File | Purpose |
|------|---------|
| `src/api/client.ts` | add `apiPost`, `apiPut`, `apiDelete`, `ApiError` (status + parsed body); make `apiGet` accept query params |
| `src/api/contacts.ts` | `listContacts(params)`, `getContact(id)`, `createContact(input)`, `updateContact(id, input)`, `deleteContact(id)` |
| `src/types/contact.ts` | `Contact`, `ContactInput`, `ContactListResponse`, `ContactListParams` |
| `src/validation/contact.ts` | `validateContact(input)` returns field errors; same rules as backend |
| `src/store/index.ts` | `configureStore`, `RootState`, `AppDispatch` |
| `src/store/hooks.ts` | typed `useAppDispatch`, `useAppSelector` |
| `src/store/contactsSlice.ts` | state: `items`, `total`, `page`, `pageSize`, `search`, `listStatus`, `current`, `currentStatus`, `saveStatus`, `error`. Thunks: `fetchContacts`, `fetchContact`, `saveContact` (create or update), `removeContact` |
| `src/router.tsx` | route table |
| `src/main.tsx` | wrap in redux `Provider` + `RouterProvider` |
| `src/App.tsx` | becomes layout shell: header + API status + `<Outlet />` (existing health check kept) |
| `src/pages/ContactListPage.tsx` | search, table, pagination, delete flow, link to new/edit |
| `src/pages/ContactFormPage.tsx` | reads `:id`, loads record in edit mode, renders `ContactForm`, navigates to list on success |
| `src/components/contacts/ContactForm.tsx` | controlled inputs for first name, phone; inline errors; submit/cancel |
| `src/components/contacts/ContactTable.tsx` | rows, edit link, delete button, empty state |
| `src/components/contacts/SearchBox.tsx` | debounced input (300 ms) |
| `src/components/Pagination.tsx` | prev/next + page info, disabled at edges |
| `src/components/ConfirmDialog.tsx` | modal confirm for delete |

## Behavior

- List: loads on mount and whenever `search` or `page` changes. Changing search resets page to 1. If deleting the last row of a page > 1, go to previous page. Shows loading, error with retry, and empty state.
- Form: create mode starts empty; edit mode fetches by id (loading state, 404 shows not-found message). Client validation on submit and on blur. Server 422 detail mapped to field errors. Submit button disabled while saving. Success navigates to `/contacts`.
- Phone input: trims whitespace before send. Keep as text input (`type="tel"`).
- Styling: Tailwind utility classes. No UI library.
- Accessibility: labels tied to inputs, `aria-invalid` + error text via `aria-describedby`, dialog focus and Escape to close.

## Tests

- `validation/contact.test.ts`: valid, empty name, long name, bad phone formats, trimming.
- `api/contacts.test.ts`: mock `fetch`; correct URL, method, query string, error mapping.
- `store/contactsSlice.test.ts`: thunk states (pending/fulfilled/rejected), page reset on search.
- `components/contacts/ContactForm.test.tsx`: shows errors, blocks invalid submit, submits trimmed values, prefill in edit mode.
- `components/contacts/ContactTable.test.tsx`: rows, empty state, delete click.
- `components/Pagination.test.tsx`, `ConfirmDialog.test.tsx`.
- `pages/ContactListPage.test.tsx` and `pages/ContactFormPage.test.tsx`: render with `MemoryRouter` + store, mock API module.
- Run: `npm test`, `npm run lint`, `npm run build`.

## Config

- No change to `.env.example` (only `VITE_API_URL`). Update `frontend/README.md` with routes and structure.
