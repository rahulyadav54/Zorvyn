# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS v4 + shadcn/ui
- **Charts**: Recharts
- **State**: React Context + TanStack Query
- **Routing**: Wouter

## Artifacts

### Finance Dashboard (`artifacts/finance-dashboard`)
A personal financial dashboard app (FinTrack) with:
- Dashboard overview (summary cards, balance trend chart, category spending breakdown)
- Transactions list with search, filtering, sorting
- Insights page (top spending category, MoM changes, savings rate, biggest expense)
- Role-based UI (Viewer = read-only, Admin = full CRUD)
- Dark mode toggle

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (transactions + dashboard routes)
│   └── finance-dashboard/  # React + Vite frontend
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           └── transactions.ts  # Transactions table
├── scripts/                # Utility scripts
│   └── src/seed-transactions.ts  # DB seed script
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

### `transactions`
- `id` serial PK
- `date` date NOT NULL
- `description` text NOT NULL
- `amount` numeric(12,2) NOT NULL
- `category` text NOT NULL
- `type` "income" | "expense" NOT NULL
- `createdAt`, `updatedAt` timestamps

## API Endpoints

All under `/api`:
- `GET /healthz` — health check
- `GET /transactions` — list with filters (category, type, search, sortBy, sortOrder, startDate, endDate)
- `POST /transactions` — create
- `GET /transactions/:id` — get one
- `PUT /transactions/:id` — update
- `DELETE /transactions/:id` — delete
- `GET /dashboard/summary` — totals + this/last month comparison
- `GET /dashboard/balance-trend` — 6-month monthly income/expenses/balance
- `GET /dashboard/category-breakdown` — expense totals per category
- `GET /dashboard/insights` — top category, MoM changes, savings rate, biggest expense

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in `references`

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate React Query hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes
- `pnpm --filter @workspace/scripts run seed-transactions` — seed transaction data
