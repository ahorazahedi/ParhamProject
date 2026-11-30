# Backend plan

All under `backend/`. Pattern: Controller -> Service -> Model, Pydantic views.

## Files

| File | Purpose |
|------|---------|
| `app/models/contact.py` | `Contact(Base)`: `id`, `first_name` (String 100, not null), `phone_number` (String 20, not null, indexed), `created_at`, `updated_at` (server defaults, `updated_at` onupdate) |
| `app/models/__init__.py` | import `Contact` so Alembic autogenerate and `Base.metadata` see it |
| `migrations/versions/<rev>_create_contacts.py` | generated via `alembic revision --autogenerate`, reviewed by hand |
| `app/views/contact.py` | `ContactCreate`, `ContactUpdate`, `ContactRead`, `ContactListResponse` |
| `app/services/contact_service.py` | `list_contacts`, `get_contact`, `create_contact`, `update_contact`, `delete_contact` |
| `app/core/errors.py` | `NotFoundError` domain exception (service raises it) |
| `app/main.py` | register exception handler: `NotFoundError` -> 404 `{"detail": ...}` |
| `app/controllers/contact_controller.py` | router prefix `/contacts`, tag `contacts` |
| `app/controllers/__init__.py` | `api_router.include_router(contact_controller.router)` |
| `README.md` | document endpoints and schemas (project rule) |

## Views (Pydantic)

- `ContactBase`: `first_name: str` (strip, min 1, max 100), `phone_number: str` (strip, pattern `^\+?\d{7,15}$`).
- `ContactCreate(ContactBase)`, `ContactUpdate(ContactBase)`: same fields, separate classes so they can diverge.
- `ContactRead(ContactBase)`: adds `id`, `created_at`, `updated_at`; `from_attributes=True`.
- `ContactListResponse`: `items: list[ContactRead]`, `total: int`, `page: int`, `page_size: int`.

## API contract

All prefixed `/api`.

| Method | Path | Body / query | Success | Errors |
|--------|------|--------------|---------|--------|
| GET | `/contacts` | `?search=&page=1&page_size=10` | 200 `ContactListResponse` | 422 bad page params |
| GET | `/contacts/{id}` | | 200 `ContactRead` | 404 |
| POST | `/contacts` | `ContactCreate` | 201 `ContactRead` | 422 |
| PUT | `/contacts/{id}` | `ContactUpdate` | 200 `ContactRead` | 404, 422 |
| DELETE | `/contacts/{id}` | | 204 | 404 |

Query rules: `page >= 1`, `1 <= page_size <= 100`. `search` trimmed; empty means no filter. Order by `id` descending (newest first), stable for paging.

## Service rules

- `list_contacts(db, search, page, page_size)`: build filter (`ilike` on both columns), count total with same filter, apply offset/limit.
- `get_contact` raises `NotFoundError` if missing.
- `update_contact`/`delete_contact` reuse `get_contact`.
- Commit inside service functions; controller never touches the session beyond passing it.

## Tests (`backend/tests/`)

- `services/test_contact_service.py` (uses `db` fixture): create, get, get-missing raises, update, delete, list paging (total, page slicing), search by name, search by phone, search no match.
- `controllers/test_contact_controller.py` (uses `client` fixture): every endpoint happy path; 404 on get/put/delete missing; 422 on empty name, bad phone, too-long name, `page=0`, `page_size=101`; name/phone trimmed.
- Run: `uv run pytest`, `uv run ruff check . && uv run ruff format .`.

## Notes

- Do not add phone uniqueness (decided).
- Alembic: confirm `migrations/env.py` uses `settings.database_url` and `Base.metadata`; run `uv run alembic upgrade head` once to verify.
