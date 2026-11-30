# ParhamProject

Simple internal company dashboard. Backend and frontend live in separate folders and are developed, run and deployed independently.

Remote: https://github.com/ahorazahedi/ParhamProject.git (default branch: `main`)

## Layout

```
ParhamProject/
├── backend/    # API server: data access, business logic, auth
├── frontend/   # Dashboard UI: consumes the backend API only
└── CLAUDE.md
```

## Tech stack

- Backend: Python + FastAPI, managed with `uv` (`pyproject.toml` + `uv.lock`). Pydantic models for request/response schemas. Tests with `pytest`, lint/format with `ruff`. Database: TBD.
- Frontend: React + TypeScript on Vite, managed with `npm` (`package.json` + `package-lock.json`). Tests with Vitest + Testing Library (jsdom), lint with oxlint. UI/chart library: TBD.

## Commands

| Task | Backend (`cd backend`) | Frontend (`cd frontend`) |
|------|------------------------|--------------------------|
| Install | `uv sync` | `npm install` |
| Dev server | `uv run fastapi dev app/main.py` (http://localhost:8000, docs at `/docs`) | `npm run dev` (http://localhost:5173) |
| Test | `uv run pytest` | `npm test` |
| Lint/format | `uv run ruff check . && uv run ruff format .` | `npm run lint` |
| Build | n/a | `npm run build` |

## Conventions

- Backend code lives in `backend/app/` (`main.py` creates the FastAPI app; routes in `app/routers/`, schemas in `app/schemas/`). Tests in `backend/tests/`.
- All API routes are prefixed with `/api`. Backend enables CORS for the frontend dev origin (`http://localhost:5173`), set via env.
- Backend settings load from env / `backend/.env` via `app/config.py` (pydantic-settings).
- Frontend reads the API base URL from `VITE_API_URL` (see `frontend/.env.example`). All API calls go through `frontend/src/api/client.ts`. Use function components and hooks only. Tests sit next to the component (`*.test.tsx`).

## Rules

- Keep `backend/` and `frontend/` decoupled. Frontend talks to backend only over HTTP API; no shared imports across folders.
- Each folder has its own dependency manifest, lockfile, `.env.example` and README.
- Never commit secrets. `.env` files stay git-ignored; document required variables in `.env.example`.
- API base URL in frontend comes from env config, never hard-coded.
- Keep API contracts (routes, request/response shapes) documented in `backend/README.md` and update them with any endpoint change.
- Add or update tests with every behavior change; run them before committing.

## Git

- Work on feature branches; merge to `main` via pull request.
- Small, focused commits with Conventional Commits messages (`feat:`, `fix:`, `chore:` ...), scoped where useful (`feat(backend): ...`).
- Never mention Claude or Anthropic in commit messages or PRs; no co-author trailers.
