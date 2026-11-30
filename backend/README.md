# Backend

FastAPI service for the ParhamProject dashboard.

## Setup

```bash
uv sync
cp .env.example .env
uv run fastapi dev app/main.py
```

API runs at http://localhost:8000. Interactive docs at http://localhost:8000/docs.

## Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `CORS_ORIGINS` | `["http://localhost:5173"]` | Origins allowed to call the API |

## API

All routes are prefixed with `/api`.

| Method | Path | Response |
|--------|------|----------|
| GET | `/api/health` | `{"status": "ok"}` |
