# Architecture

Company dashboard split into two independent apps:

- **`backend/`**: FastAPI REST API, organized as **MVC + services**, SQLite via SQLAlchemy 2.0, migrations with Alembic.
- **`frontend/`**: React + TypeScript (Vite), **shadcn/ui** as UI kit (Tailwind CSS v4), **Redux Toolkit** for state, **RTK Query** for API calls, organized **by feature**.

The frontend talks to the backend only over HTTP (`/api/...`). No code is shared between the two folders.

```
ParhamProject/
├── backend/          # FastAPI API (MVC + services)
├── frontend/         # React dashboard (feature-based)
├── ARCHITECTURE.md   # this file: where each part lives
└── CLAUDE.md         # working rules and commands
```

---

## Backend (`backend/`)

### Layers

FastAPI has no built-in MVC, so the project maps it like this:

| MVC role | Folder | Contains | May import |
|----------|--------|----------|------------|
| **Model** | `app/models/` | SQLAlchemy ORM classes (database tables) | `app/core` |
| **View** | `app/views/` | Pydantic schemas: request bodies and response shapes (what the client sees) | nothing app-specific |
| **Controller** | `app/controllers/` | FastAPI `APIRouter` route handlers: parse request, call a service, return a view | `services`, `views`, `core` |
| Service | `app/services/` | Business logic and database queries | `models`, `views`, `core` |
| Core | `app/core/` | Settings (`config.py`), DB engine/session (`database.py`) | nothing app-specific |

Request flow:

```
HTTP request
  → controller (app/controllers/*_controller.py)   validates input with a view schema
  → service    (app/services/*_service.py)         business logic, queries models via Session
  → model      (app/models/*.py)                   SQLAlchemy tables
  ← service returns a view schema
  ← controller returns it; FastAPI serializes it to JSON
```

Rules:

- Controllers stay thin: no SQL, no business rules. They call one service function per request.
- Services never import FastAPI (`Request`, `HTTPException`, ...). Raise domain exceptions; controllers turn them into HTTP errors.
- Models never leave the backend: controllers always return a view schema, never an ORM object.
- The DB session comes from the `get_db` dependency in `app/core/database.py` and is passed from controller to service.

### Folder map

```
backend/
├── app/
│   ├── main.py                  # creates FastAPI app, CORS, mounts api_router
│   ├── core/
│   │   ├── config.py            # Settings from env / .env (pydantic-settings)
│   │   └── database.py          # engine, SessionLocal, get_db dependency
│   ├── models/
│   │   ├── __init__.py          # imports every model (needed by Alembic autogenerate)
│   │   └── base.py              # DeclarativeBase for all models
│   ├── views/
│   │   └── health.py            # HealthResponse schema
│   ├── controllers/
│   │   ├── __init__.py          # api_router (/api prefix): register every controller here
│   │   └── health_controller.py # GET /api/health
│   └── services/
│       └── health_service.py    # checks DB connection
├── migrations/                  # Alembic: env.py reads DATABASE_URL and Base.metadata
│   └── versions/                # generated migration scripts
├── tests/
│   ├── conftest.py              # in-memory SQLite `db` fixture and `client` fixture
│   ├── controllers/             # HTTP tests through TestClient
│   └── services/                # service tests against the `db` fixture
├── data/                        # local SQLite file (git-ignored)
├── alembic.ini
├── pyproject.toml / uv.lock
└── .env.example
```

### Adding a backend resource (example: `sales`)

1. Model: `app/models/sale.py` (class `Sale(Base)`), then import it in `app/models/__init__.py`.
2. Migration: `uv run alembic revision --autogenerate -m "add sales"` and `uv run alembic upgrade head`.
3. Views: `app/views/sale.py` (`SaleCreate`, `SaleResponse`, ...).
4. Service: `app/services/sale_service.py` (functions that take a `Session`).
5. Controller: `app/controllers/sale_controller.py` (`router = APIRouter(prefix="/sales", tags=["sales"])`), then `api_router.include_router(...)` in `app/controllers/__init__.py`.
6. Tests: `tests/services/test_sale_service.py` and `tests/controllers/test_sale_controller.py`.
7. Document the new endpoints in `backend/README.md`.

### Naming

- Files: `snake_case`. Controllers end in `_controller.py`, services in `_service.py`.
- Model classes: singular (`Sale`); table names: plural (`sales`).
- View classes: `<Thing>Create`, `<Thing>Update`, `<Thing>Response`.

---

## Frontend (`frontend/`)

### Layers

| Part | Folder | Contains |
|------|--------|----------|
| App shell | `src/app/` | `App.tsx` (root component), `store.ts` (Redux store), `hooks.ts` (typed `useAppDispatch` / `useAppSelector`) |
| API | `src/services/api.ts` | The single RTK Query `api` (base URL from `VITE_API_URL`). Features extend it; nothing else calls `fetch`. |
| Features | `src/features/<feature>/` | Everything for one dashboard feature: endpoints, slice, components, types, tests |
| Pages | `src/pages/` | Page-level components that arrange feature widgets |
| shadcn UI kit | `src/components/ui/` | Generated by the shadcn CLI. Do not hand-edit except for deliberate theme changes. |
| Shared components | `src/components/layout/` (and other `src/components/<group>/`) | App-wide components built from shadcn parts (header, sidebar, layout) |
| Utilities | `src/lib/` | `utils.ts` (`cn()` class helper from shadcn) and other pure helpers |
| Shared hooks | `src/hooks/` | Hooks used by several features (create when needed; shadcn also installs hooks here) |
| Test helpers | `src/test/` | `setup.ts` (jest-dom), `renderWithStore.tsx` (render inside a fresh store) |
| Theme | `src/index.css` | Tailwind import and shadcn CSS variables (colors, radius, dark mode) |

### State management

- **Server data** (anything from the backend) lives in **RTK Query**. Each feature adds endpoints with `api.injectEndpoints` in `src/features/<feature>/api.ts` and exports the generated hooks (`useGetSalesQuery`, ...). Do not copy API data into slices.
- **Client/UI state** (filters, selected date range, open panels) lives in a Redux Toolkit slice: `src/features/<feature>/<feature>Slice.ts`, registered in `rootReducer` in `src/app/store.ts`.
- Local component state (`useState`) is fine for state used by one component only.
- Always use `useAppDispatch` / `useAppSelector` from `src/app/hooks.ts`.

Data flow:

```
component → useGetXQuery()  (src/features/x/api.ts)
          → api             (src/services/api.ts, fetchBaseQuery → ${VITE_API_URL}/api)
          → backend controller
```

### Folder map

```
frontend/
├── src/
│   ├── main.tsx                     # mounts <App /> inside Redux <Provider>
│   ├── index.css                    # Tailwind + shadcn theme variables
│   ├── app/
│   │   ├── App.tsx
│   │   ├── store.ts                 # rootReducer, makeStore(), store, RootState, AppDispatch
│   │   └── hooks.ts
│   ├── services/
│   │   └── api.ts                   # createApi base (RTK Query)
│   ├── features/
│   │   └── health/
│   │       ├── api.ts               # getHealth endpoint → useGetHealthQuery
│   │       ├── types.ts             # Health type (mirrors backend HealthResponse view)
│   │       ├── ApiStatusBadge.tsx   # header badge: API online/offline
│   │       └── ApiStatusBadge.test.tsx
│   ├── pages/
│   │   └── DashboardPage.tsx
│   ├── components/
│   │   ├── ui/                      # shadcn: button, card, badge, ...
│   │   └── layout/
│   │       └── DashboardLayout.tsx  # header + main content area
│   ├── lib/
│   │   └── utils.ts                 # cn()
│   └── test/
│       ├── setup.ts
│       └── renderWithStore.tsx
├── components.json                  # shadcn CLI config (aliases, style, base color)
├── vite.config.ts                   # React + Tailwind plugins, @ alias, Vitest config
├── tsconfig*.json                   # `@/*` → `src/*`
└── .env.example
```

### Adding a frontend feature (example: `sales`)

1. Types: `src/features/sales/types.ts`, matching the backend view schemas.
2. Endpoints: `src/features/sales/api.ts` with `api.injectEndpoints`. Add tag types to `src/services/api.ts` if you need cache invalidation.
3. UI state (only if needed): `src/features/sales/salesSlice.ts`, then register it in `src/app/store.ts`.
4. Components: `src/features/sales/SalesChart.tsx`, ... built from `@/components/ui/*`.
5. Missing shadcn components: `npx shadcn@latest add <name>` (from `frontend/`).
6. Place the widget on a page in `src/pages/`.
7. Tests next to the component: `src/features/sales/SalesChart.test.tsx` using `renderWithStore`.

### Naming and imports

- Components: `PascalCase.tsx`, named exports. Hooks: `useThing.ts`. Slices: `<feature>Slice.ts`.
- Import across folders with the `@/` alias (`@/components/ui/card`). Use relative imports only inside the same feature folder.
- Features may import from `app`, `services`, `components`, `lib`, `hooks`. Avoid importing one feature from another; move shared code to `components/` or `lib/`.
