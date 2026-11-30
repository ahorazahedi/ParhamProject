# Todo: Contacts form

Mark `[x]` when done. Run tests + lint before each commit.

## 0. Prep
- [ ] Commit or merge pending `feat/architecture` scaffold work
- [ ] Create branch `feat/contacts`

## 1. Backend
- [ ] `app/core/errors.py`: `NotFoundError` + 404 handler in `main.py`
- [ ] `app/models/contact.py` + export in `models/__init__.py`
- [ ] Alembic migration for `contacts`; verify `upgrade head`
- [ ] `app/views/contact.py` (Create, Update, Read, ListResponse) with validation
- [ ] `app/services/contact_service.py` (list/search/paginate, get, create, update, delete)
- [ ] Service tests (`tests/services/test_contact_service.py`)
- [ ] `app/controllers/contact_controller.py` + register in `controllers/__init__.py`
- [ ] Controller tests (`tests/controllers/test_contact_controller.py`)
- [ ] Update `backend/README.md` API table and schemas
- [ ] `uv run pytest` and `uv run ruff check . && uv run ruff format .` pass
- [ ] Commit: `feat(backend): add contacts CRUD API`

## 2. Frontend foundation
- [ ] `npm install react-router`
- [ ] Extend `src/api/client.ts` (post/put/delete, `ApiError`, query params)
- [ ] `src/types/contact.ts`
- [ ] `src/api/contacts.ts` + test
- [ ] `src/validation/contact.ts` + test
- [ ] Redux store, typed hooks, `contactsSlice` + test
- [ ] `src/router.tsx`, `main.tsx` providers, `App.tsx` as layout with `Outlet`
- [ ] Commit: `feat(frontend): add routing, store and contacts API layer`

## 3. Frontend UI
- [ ] `ConfirmDialog` + test
- [ ] `Pagination` + test
- [ ] `SearchBox` (debounced)
- [ ] `ContactTable` + test
- [ ] `ContactForm` + test
- [ ] `ContactListPage` + test
- [ ] `ContactFormPage` (create + edit) + test
- [ ] NotFound page
- [ ] Update `frontend/README.md`
- [ ] `npm test`, `npm run lint`, `npm run build` pass
- [ ] Commit: `feat(frontend): add contacts list and form pages`

## 4. Verify end to end
- [ ] Run both servers; create, search, edit, paginate (create >10), delete in browser
- [ ] Check 422 mapping and 404 edit page manually
- [ ] Update root `CLAUDE.md` if layout/commands changed (new dirs, react-router)

## 5. Ship
- [ ] Push `feat/contacts`, open PR to `main` (no Claude/Anthropic mention)
