# Frontend

React + TypeScript dashboard UI for ParhamProject, built with Vite, shadcn/ui and Redux Toolkit (RTK Query). See [../ARCHITECTURE.md](../ARCHITECTURE.md).

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

App runs at http://localhost:5173. Start the backend first so the API status shows `online`.

## Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL |

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Dev server |
| `npm test` | Run Vitest tests |
| `npm run lint` | Lint with oxlint |
| `npm run build` | Type-check and build to `dist/` |
| `npx shadcn@latest add <name>` | Add a shadcn/ui component to `src/components/ui/` |

## Routes

Router: `react-router` (`src/app/router.tsx`, `createBrowserRouter`). `App` is the layout shell (header + API status) and renders the matched page in an `<Outlet />`.

| Path | Page |
|------|------|
| `/` | redirects to `/contacts` |
| `/contacts` | `ContactListPage`: search (debounced 300 ms), table, pagination, delete with confirm |
| `/contacts/new` | `ContactFormPage` (create) |
| `/contacts/:id/edit` | `ContactFormPage` (edit; shows "Contact not found" on 404) |
| `*` | `NotFoundPage` |

## Contacts feature

Lives in `src/features/contacts/`:

| File | Purpose |
|------|---------|
| `api.ts` | RTK Query endpoints (`useListContactsQuery`, `useGetContactQuery`, `useCreate/Update/DeleteContactMutation`), plus `errorStatus` and `fieldErrorsFromError` (maps FastAPI 422 `detail` to form field errors) |
| `contactsSlice.ts` | UI state only: `search`, `page`, `pageSize`. Changing `search` resets `page` to 1 |
| `validation.ts` | Client-side rules, same as backend: `first_name` 1-100 chars, `phone_number` `^\+?\d{7,15}$`, both trimmed |
| `types.ts` | Types mirroring the backend contact views |
| `ContactForm`, `ContactTable`, `SearchBox` | Presentational components |

Shared: `src/components/Pagination.tsx`, `src/components/ConfirmDialog.tsx`. Pages are in `src/pages/`.

API used (all under `${VITE_API_URL}/api`): `GET /contacts?search&page&page_size`, `GET/PUT/DELETE /contacts/{id}`, `POST /contacts`. Contract: [../backend/README.md](../backend/README.md).

## Testing

Tests sit next to the code. API calls are mocked by stubbing `fetch` (`src/test/mockApi.ts`); `src/test/renderWithRouter.tsx` renders routes in a fresh store.
