# IT Service Desk

🇬🇧 **English** | [🇷🇺 Русский](README.ru.md)

**Vue 3 on the front, NestJS on the back**: a fullstack help-desk portal built to production
standards — a pnpm + Turborepo monorepo with a **Nuxt 4 (Vue 3, Composition API, Pinia)** SPA and a
**NestJS 12 API** over **PostgreSQL + Prisma**. Role-based access
(requester / agent / admin), a computed **SLA engine**, a **socket.io realtime** channel that pushes
ticket changes to every open list, and a **BullMQ** queue driving SLA scans and simulated
notifications. Auth is JWT access tokens plus a rotating httpOnly refresh cookie. EN/RU UI, server-side
pagination and filtering, typed client generated from the OpenAPI spec, and CI that runs unit, build
and Playwright e2e against a real Postgres.

[![CI](https://github.com/ramach05/service-desk/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ramach05/service-desk/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2022-3c873a)](.nvmrc)
[![pnpm](https://img.shields.io/badge/pnpm-10.15-orange)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)](packages/config/tsconfig/base.json)
[![Tests](https://img.shields.io/badge/tests-82%20Vitest%20%2B%205%20Playwright-brightgreen)](#testing)
[![Vue 3](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs)](apps/web)
[![Nuxt 4](https://img.shields.io/badge/Nuxt-4-020421?logo=nuxt)](apps/web)

**Contents**: [Screens](#screens) · [Why this project](#why-this-project) · [Features](#features) · [Architecture](#architecture) ·
[Stack & why](#stack--why) · [Auth & RBAC](#auth--rbac) · [SLA & queues](#sla--queues) ·
[Realtime](#realtime) · [Testing](#testing) · [CI](#ci) · [Quick start](#quick-start) ·
[Commands](#commands) · [Trade-offs](#trade-offs) · [Roadmap](#roadmap) · [Author](#author)

## Screens

Login · tickets list with filters · ticket detail with comments and status transitions · agent
dashboard · admin catalog. Captured from the production build by `pnpm test:e2e:shots`.

| Sign in | Ticket queue with filters |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Tickets](docs/screenshots/tickets.png) |
| **Ticket detail** — comments + role-gated actions | **Agent dashboard** — SLA and workload metrics |
| ![Ticket](docs/screenshots/ticket.png) | ![Dashboard](docs/screenshots/dashboard.png) |

## Why this project

My first production-grade app on **Vue 3 + Nuxt 4**, written after years of React. The code uses the
framework's own toolkit — `<script setup>` components, Pinia stores, Nuxt route middleware and i18n —
instead of re-enacting React patterns in Vue. The NestJS side keeps the fullstack bar: a typed
OpenAPI contract, queues, realtime, and tests that gate every merge.

## Features

- **Auth**: register/login/logout, JWT access token in memory + `localStorage`, rotating httpOnly
  `SameSite=Lax` refresh cookie; the session is restored on reload from the cookie or the stored token.
- **RBAC**: three roles. A requester sees and acts only on their own tickets; agents work the queue and
  self-assign; admins manage categories, assign anyone and reopen closed tickets. Enforced by a
  `RolesGuard` on the API and mirrored in the UI (menus, actions, allowed transitions).
- **Tickets**: server-side pagination, filter by status / priority / category / assignee / "only mine",
  full-text search, sort by created / updated / SLA. Status changes follow a shared transition graph,
  so the API and the UI can never disagree about what is legal.
- **SLA**: each ticket gets a resolution deadline from priority or a per-category override; tickets are
  flagged `at risk` (near deadline) or `breached` (missed, still active). A scheduled BullMQ job scans
  for new breaches and fans them out over the socket.
- **Realtime**: every authenticated browser joins one `tickets` room; created / updated / commented /
  breached events invalidate the right query cache so open lists update without a refresh.
- **Agent dashboard**: totals, breakdowns by status and priority, breached / at-risk / unassigned
  counts, resolved-in-7-days and mean time to resolution.
- **Admin**: category catalog with per-category SLA override; staff directory for the assignment picker.
- **EN/RU** UI via `@nuxtjs/i18n` (Russian default, English dictionary); a clean light enterprise theme
  from PrimeVue 4 + Tailwind 4.

## Architecture

```mermaid
flowchart LR
  browser[Browser<br/>Vue 3 SPA]
  subgraph web[apps/web · Nuxt 4]
    ui[Pages + components]
    q[TanStack Vue Query cache]
    io[socket.io-client]
  end
  subgraph api[apps/api · NestJS 12]
    rest[REST controllers]
    guard[JwtAuthGuard + RolesGuard]
    svc[Tickets / Metrics / Categories services]
    gw[tickets.gateway<br/>socket.io]
    q2[BullMQ processors]
  end
  pg[(PostgreSQL 16<br/>Prisma)]
  redis[(Redis 7)]

  browser --- ui
  ui --> q -->|fetch /api, Bearer| rest
  io <-->|auth.token handshake| gw
  rest --> guard --> svc --> pg
  svc -->|broadcast| gw
  svc -->|enqueue| q2 --> redis
  q2 -->|scan / notify| svc
  api -->|openapi.json| gen[openapi-typescript → types/api-schema.d.ts]
  gen --> q
```

```
apps/api        NestJS: auth, tickets, categories, metrics, realtime gateway, BullMQ queues,
                Prisma schema + seed, OpenAPI at /docs, unit-tested services
apps/web        Nuxt 4 SPA (ssr:false): Pinia session store, TanStack Vue Query, PrimeVue UI,
                socket.io bridge to the query cache, i18n, Vitest for stores/components
packages/shared zod contracts, DTO interfaces, SLA math, transition graph, realtime event names
packages/config shared tsconfig bases
e2e             Playwright flows on production builds (login, create, agent status change, realtime)
```

`@service-desk/shared` is the seam: the API validates against it, the web layer types against it, and
`types/api-schema.d.ts` (generated, committed) pins the wire contract so a server change that drifts
from the client fails at build time.

## Stack & why

| Choice | Why |
| --- | --- |
| **Nuxt 4 SPA (`ssr:false`)** | The whole app sits behind an auth wall; there is nothing to SEO-index, and dropping SSR removes hydration/cookie edge cases across the API boundary. |
| **Pinia + TanStack Vue Query** | Session and socket state in Pinia; every server read (list, detail, dashboard, categories) is a query — cache keys double as the realtime invalidation targets. |
| **openapi-typescript** | The NestJS/Swagger spec is the source of truth for the client; auth types come from the generated `components.schemas`, the shared package supplies domain DTOs. |
| **PrimeVue 4 + Tailwind 4** | PrimeVue gives accessible controls (Select, Dialog, Toast, Paginator); Tailwind handles layout/spacing. PrimeVue's own reset is disabled so Tailwind owns the base. |
| **NestJS 12 + Prisma** | Guard-based RBAC, OpenAPI for free, and a typed schema with `db push` + a deterministic seed. |
| **socket.io + JWT handshake** | The gateway authenticates the access token on connect and drops unverified sockets; a single room keeps the fan-out trivial. |
| **BullMQ + Redis** | SLA scanning and notification dispatch are async work that must not fail the request that triggered it; errors are logged and swallowed on purpose. |
| **pnpm + Turborepo** | Real build order (`shared → api/web`) with a cache around lint/typecheck/test/build. |

## Auth & RBAC

- Access token: short-lived JWT, kept in memory and `localStorage`, attached as `Authorization: Bearer`.
- Refresh token: a **rotating httpOnly `SameSite=Lax` cookie** scoped to `/api/auth`; `POST /auth/refresh`
  swaps it for a fresh pair, so JS never reads the long-lived secret.
- Two JWT services, two secrets; a `typ` claim stops a refresh token being replayed as access.
- `JwtAuthGuard` protects everything by default (`@Public()` opts out); `RolesGuard` reads `@Roles()`.
- Authorization is in the services, not just the guards: a requester can only act on their own tickets,
  agents self-assign only, only admins clear an assignee or reopen a closed ticket.

## SLA & queues

- A ticket's deadline is `createdAt + slaHours`, where `slaHours` is the category override when set
  and positive, otherwise the priority default (`urgent 8h · high 24h · medium 48h · low 72h`).
- `at risk` is the last 4 hours before the deadline; `breached` is past it while still `open`/`in_progress`.
- A cron BullMQ job (`*/5 * * * *`) finds active, past-due tickets that have not been alerted, marks them,
  and pushes a `ticket:sla-breached` event plus a queued notification.

## Realtime

One socket per browser, authenticated by the access token in `auth.token`. Four server events
(`ticket:created|updated|commented|sla-breached`) map to TanStack Query invalidations: list/dashboard
keys always, and the specific ticket detail when its id matches the open page. If Redis or the socket
is unavailable the app degrades to plain request/response — nothing breaks, updates just need a refetch.

## Testing

```
82 Vitest unit tests — shared 23 · api 45 (services, guards, SLA processor, metrics windows, with fake repositories)
                     · web 14 (auth store, SLA tags, date/relative formatters)
5 Playwright e2e flows on production builds — login + redirect guard, requester create, agent status change, realtime
```

- API unit tests exercise the real services against in-memory fake repositories, so RBAC, SLA math and
  the state machine are covered without a database.
- Web unit tests mount the presentational tags with a real vue-i18n instance and drive the auth store
  against a mocked api layer.
- e2e boots the built API and the built web server and drives Chromium; the realtime spec opens two
  contexts and asserts that an agent's status change appears on the requester's list without a reload.

## CI

`.github/workflows/ci.yml`:

- **quality** — `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (Node 22, pnpm 10).
- **e2e** — `postgres:16` + `redis:7` service containers, `prisma db push` + seed, Playwright Chromium
  on production builds, artifact upload on failure.

## Quick start

Requires Node ≥ 22 and Docker.

```bash
pnpm install
docker compose up -d            # postgres:16 on 5432, redis:7 on 6379
pnpm db:setup                   # prisma db push + seed (users, categories, tickets)
pnpm build                      # build shared, api and web once
pnpm --filter @service-desk/api start:prod   # api on http://localhost:3001/api, docs at /docs
pnpm --filter @service-desk/web dev          # web on http://localhost:3000
```

For day-to-day development, `pnpm dev` runs the api (`node --watch`) and the web dev server together.
API docs: <http://localhost:3001/docs>.

Seed accounts (password `Passw0rd!`): `eve@example.com` (requester), `bob@servicedesk.local` and
`nina@servicedesk.local` (agents), `admin@servicedesk.local` (admin).

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Turborepo: api watch + web dev server |
| `pnpm lint` | ESLint (flat config, type-aware) across every package |
| `pnpm typecheck` | `tsc`/`vue-tsc` in api, shared and web |
| `pnpm test` | Vitest unit suites (shared, api, web) |
| `pnpm build` | Production builds of all packages |
| `pnpm test:e2e` | Playwright flows (needs Docker + `pnpm build`) |
| `pnpm test:e2e:shots` | Capture `docs/screenshots/*.png` from the running app |
| `pnpm codegen` | Rebuild the API, regenerate `openapi.json` and `types/api-schema.d.ts` |
| `pnpm db:setup` | `prisma db push` + seed against the compose database |

Regenerate the typed client after any API change: `pnpm codegen`. The committed
`apps/web/types/api-schema.d.ts` and `apps/api/openapi.json` are what CI builds against.

## Trade-offs

Honest scope: this is a demo-scale portal, not a multi-tenant platform.

- **SPA, no SSR.** Everything is behind login; SSR would add a server runtime and cache for pages no
  crawler reaches. The trade is a blank first paint until JS runs.
- **Access token in `localStorage`.** Convenient for a pure SPA split from the API, and revocable via
  the refresh rotation; a strictly httpOnly cookie session would need the API to serve the SPA same-origin.
- **One socket room.** A single `tickets` room is fine at demo scale; per-team rooms or authz-filtered
  broadcasts would be the next step when audiences diverge.
- **`db push` over committed migrations.** There is no release history to migrate yet; Prisma pushes the
  schema and a deterministic seed resets state. Real deployments would switch to `prisma migrate`.
- **Notifications are simulated.** The consumer logs the notice instead of calling SMTP, to keep the
  producer/consumer contract without external secrets.

## Roadmap

- user administration (create staff, change roles) behind the existing `users` module
- per-team socket rooms and authorization-filtered broadcasts
- committed Prisma migrations + a `migrate deploy` path in CI
- attachment uploads on tickets and an audit log of status changes

## License

[MIT](LICENSE)

## Author

**Roman Kovalenko** — solo author: architecture, frontend (Nuxt / Vue / Pinia), backend
(NestJS / Prisma / realtime), tests and CI.

[github.com/ramach05](https://github.com/ramach05) · [t.me/ramach05](https://t.me/ramach05)
