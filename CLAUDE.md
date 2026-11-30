# ParhamProject

Simple internal company dashboard. Backend and frontend live in separate folders and are developed, run and deployed independently.

Remote: https://github.com/ahorazahedi/ParhamProject.git (default branch: `main`)

## Layout

```
ParhamProject/
├── backend/    # API server: data access, business logic, auth
├── frontend/   # Dashboard UI: consumes the backend API only
├── ARCHITECTURE.md
└── CLAUDE.md
```

**Read [ARCHITECTURE.md](ARCHITECTURE.md) before adding or moving code.** It defines where each part of the app lives (backend MVC layers, frontend feature folders, Redux/RTK Query usage) and step-by-step recipes for adding a backend resource or a frontend feature. Keep it updated when the structure changes.

## Tech stack

- Backend: Python + FastAPI, MVC + services pattern, managed with `uv` (`pyproject.toml` + `uv.lock`). SQLite via SQLAlchemy 2.0, migrations with Alembic. Pydantic schemas as views. Tests with `pytest`, lint/format with `ruff`.
- Frontend: React + TypeScript on Vite, managed with `npm` (`package.json` + `package-lock.json`). UI kit: shadcn/ui on Tailwind CSS v4. State: Redux Toolkit, server data via RTK Query. Tests with Vitest + Testing Library (jsdom), lint with oxlint. Chart library: TBD.

## Commands

| Task | Backend (`cd backend`) | Frontend (`cd frontend`) |
|------|------------------------|--------------------------|
| Install | `uv sync` | `npm install` |
| Dev server | `uv run fastapi dev app/main.py` (http://localhost:8000, docs at `/docs`) | `npm run dev` (http://localhost:5173) |
| Test | `uv run pytest` | `npm test` |
| Lint/format | `uv run ruff check . && uv run ruff format .` | `npm run lint` |
| Build | n/a | `npm run build` |
| Migrations | `uv run alembic revision --autogenerate -m "msg"` then `uv run alembic upgrade head` | n/a |
| Add UI component | n/a | `npx shadcn@latest add <name>` |

## Conventions

Full layout and rules: [ARCHITECTURE.md](ARCHITECTURE.md). Short version:

- Backend (`backend/app/`): models in `models/`, views (Pydantic schemas) in `views/`, controllers (routers) in `controllers/`, business logic in `services/`, settings and DB session in `core/`. Controllers stay thin; services hold logic; never return ORM objects.
- All API routes are prefixed with `/api` (via `api_router` in `app/controllers/__init__.py`). CORS origins and `DATABASE_URL` come from env (`backend/.env`, see `.env.example`).
- Frontend (`frontend/src/`): one folder per feature in `features/`; Redux store in `app/`; RTK Query base API in `services/api.ts`; shadcn components in `components/ui/` (CLI-generated, do not hand-edit); pages in `pages/`. Import with the `@/` alias.
- Server data goes through RTK Query (`api.injectEndpoints`), never raw `fetch`. UI state goes in feature slices. Use `useAppDispatch` / `useAppSelector`.
- Frontend reads the API base URL from `VITE_API_URL`. Use function components and hooks only. Tests sit next to the component (`*.test.tsx`).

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
