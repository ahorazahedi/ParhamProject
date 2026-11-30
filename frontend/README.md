# Frontend

React + TypeScript dashboard UI for ParhamProject, built with Vite.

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
