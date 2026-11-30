# Plan: Contacts form (first name + phone number)

Status: PLAN ONLY. Nothing implemented yet.

## Goal

Simple record management for a **Contact** with two user-editable fields:

| Field | Type | Rules |
|-------|------|-------|
| `first_name` | string | required, trimmed, 1-100 chars |
| `phone_number` | string | required, trimmed, regex `^\+?\d{7,15}$` |

DB also stores `id` (int PK), `created_at`, `updated_at`.

Two frontend pages:

1. **List page** `/contacts`: table, search box, pagination, delete with confirm, "New contact" button, "Edit" per row.
2. **Form page** `/contacts/new` and `/contacts/:id/edit`: one shared form component for create and edit.

`/` redirects to `/contacts`.

## Decisions (confirmed with user)

- Routing: `react-router` (new frontend dependency).
- Entity name: `Contact`, table `contacts`.
- Extra actions: delete with confirm, search by name/phone, pagination.
- Validation: required + phone format. No uniqueness on phone.

## Decisions (defaults chosen by me; change if wrong)

- Update uses `PUT` (full replace) since only two fields.
- Search is case-insensitive `LIKE` on `first_name` OR `phone_number`.
- Pagination: `page` (default 1), `page_size` (default 10, max 100). Response carries `total`.
- Frontend state: Redux Toolkit (already a dependency) slice with async thunks that call `src/api/client.ts`. No RTK Query, so all HTTP stays in `client.ts` per project rule.
- Validation rules live in both places: Pydantic (source of truth) and a small TS validator for instant form feedback. Server errors (422) are mapped to field errors.
- Delete is hard delete.
- DB: existing SQLite via SQLAlchemy + Alembic migration.

## Architecture followed

Backend MVC, already scaffolded on `feat/architecture`:

```
Controller (app/controllers)  ->  Service (app/services)  ->  Model (app/models)
        ^ uses View/schema (app/views, Pydantic) for request/response
```

- Controllers: HTTP only (routing, status codes, DI). No business logic, no queries.
- Services: business rules and all DB queries. No FastAPI imports. Raise domain errors.
- Models: SQLAlchemy ORM, inherit `Base`.
- Views: Pydantic request/response schemas.
- Settings via `app/core/config.py`, DB session via `get_db`.

Frontend (new, follows project conventions: function components + hooks, tests next to component, `@` alias, Tailwind):

```
Page (src/pages)  ->  Redux slice/thunks (src/store)  ->  API module (src/api/contacts.ts)  ->  client.ts
       |
       +-> presentational components (src/components/contacts)
```

- Pages: wire route params, dispatch thunks, select state. Thin.
- Components: presentational, props in / events out.
- API module: typed functions per endpoint, only layer that knows URLs.
- `client.ts`: gains `apiPost`, `apiPut`, `apiDelete`, and a typed `ApiError` carrying status + body.

## Other files in this plan

- [backend.md](backend.md): backend design, API contract, tests
- [frontend.md](frontend.md): frontend design, routes, components, tests
- [todo.md](todo.md): ordered checklist

## Git

- Branch `feat/contacts`. Note: `feat/architecture` still has uncommitted scaffold work; commit or merge that first so this branch starts from it.
- Conventional commits, scoped: `feat(backend): ...`, `feat(frontend): ...`, `docs: ...`.
- No Claude/Anthropic mention in commits or PR.
- Run tests and lint before each commit.

## Out of scope

Auth, phone uniqueness, soft delete, sorting options, bulk actions, i18n, extra fields.
