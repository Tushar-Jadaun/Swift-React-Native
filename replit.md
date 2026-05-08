# TaskFlow

A full-stack React Native (Expo) project & task management app with JWT auth, role-based access control, and a REST API backend.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/taskflow run dev` — run the Expo app (web preview + QR for native)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo SDK 54 + Expo Router v6 (file-based routing)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (jsonwebtoken + bcryptjs), stored in AsyncStorage
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/taskflow/` — Expo React Native app
  - `app/(auth)/` — Login & Register screens
  - `app/(tabs)/` — Dashboard, Projects, Tasks, Profile tabs
  - `app/project/[id].tsx` — Project detail + task list
  - `app/task/[id].tsx` — Task detail + inline edit
  - `context/AuthContext.tsx` — JWT auth context (source of truth)
  - `components/` — TaskCard, ProjectCard, StatCard, Badge, Button, Input
- `artifacts/api-server/src/routes/` — All REST route handlers
  - `auth.ts` — register / login / me
  - `projects.ts` — CRUD + members
  - `tasks.ts` — CRUD + project tasks + my-tasks
  - `dashboard.ts` — aggregated stats
  - `users.ts` — list users (admin/manager)
  - `middlewares/auth.ts` — requireAuth / requireRole / signToken
- `lib/db/src/schema.ts` — Single source of truth for DB schema
- `lib/api-spec/openapi.yaml` — OpenAPI contract
- `lib/api-zod/src/generated/api.ts` — Generated Zod schemas
- `lib/api-client-react/src/generated/` — Generated React Query hooks

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks + Zod schemas used on both client and server
- JWT stored in AsyncStorage; token getter injected into generated axios client via `setAuthTokenGetter`
- `SESSION_SECRET` env var doubles as `JWT_SECRET` — never hard-coded
- `api-zod` barrel exports only `./generated/api` (not types) to avoid re-export conflicts with orval
- Role-based access: admin > manager > member enforced in `requireRole` middleware; roles selectable at registration

## Product

- **Authentication**: Register with role selection (admin/manager/member), login with JWT, persistent sessions
- **Dashboard**: Greeting, stat cards (projects, tasks by status & priority), overdue alerts, recent task list
- **Projects**: Create/list/view/archive/delete projects; per-project task counts and member list
- **Tasks**: Create/list/filter by status/update status/edit/delete tasks; priority selection; due date support
- **Profile**: User info, role badge, sign out

## User preferences

- Use Inter font family (400/500/600/700 weights)
- Dark/light mode via `useColors()` hook reading system color scheme
- No hard-coded colors — always use the colors palette from `constants/colors.ts`

## Gotchas

- Do NOT import `zod` directly in `api-server` routes — it's not a direct dep; use `@workspace/api-zod` schemas or inline validation
- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change
- `setBaseUrl` must be called before any API requests; done at app startup using `EXPO_PUBLIC_DOMAIN`
- The shared reverse proxy routes `/api` → api-server; Expo web runs on its own port

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
