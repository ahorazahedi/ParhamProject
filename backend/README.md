# Backend

FastAPI service for the ParhamProject dashboard. MVC + services layout, SQLite via SQLAlchemy. See [../ARCHITECTURE.md](../ARCHITECTURE.md).

## Setup

```bash
uv sync
cp .env.example .env
uv run alembic upgrade head
uv run fastapi dev app/main.py
```

API runs at http://localhost:8000. Interactive docs at http://localhost:8000/docs.

## Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `CORS_ORIGINS` | `["http://localhost:5173"]` | Origins allowed to call the API |
| `DATABASE_URL` | `sqlite:///./data/app.db` | SQLAlchemy database URL |

## API

All routes are prefixed with `/api`.

| Method | Path | Response |
|--------|------|----------|
| GET | `/api/health` | `{"status": "ok", "database": "ok" \| "unavailable"}` |
| GET | `/api/contacts?search=&page=1&page_size=10` | 200 `ContactListResponse` (422 if `page < 1` or `page_size` not in 1..100) |
| GET | `/api/contacts/{id}` | 200 `ContactRead`; 404 |
| POST | `/api/contacts` | body `ContactCreate`; 201 `ContactRead`; 422 |
| PUT | `/api/contacts/{id}` | body `ContactUpdate`; 200 `ContactRead`; 404, 422 |
| DELETE | `/api/contacts/{id}` | 204; 404 |

Errors use `{"detail": ...}`. Missing resources return 404 `{"detail": "Contact not found"}`.

### Contact schemas

- `ContactCreate` / `ContactUpdate`: `first_name` (string, trimmed, 1-100 chars), `phone_number` (string, trimmed, matches `^\+?\d{7,15}$`).
- `ContactRead`: the fields above plus `id` (int), `created_at`, `updated_at` (ISO datetimes).
- `ContactListResponse`: `items` (list of `ContactRead`, newest first by `id`), `total` (int, count matching `search`), `page`, `page_size`.
- `search` is trimmed, case-insensitive substring match on `first_name` or `phone_number`; empty means no filter.
