# PMS Project API

Bun/Elysia backend for the Project frontend module, backed by PostgreSQL and Drizzle ORM.

## Run locally

```bash
cp .env.example .env
docker compose up -d postgres
bun install
bun run dev
```

The API applies pending Drizzle migrations before it starts listening. You can
still run `bun run db:migrate` separately when needed.

The API listens on `http://localhost:3000`. Check it with `GET /health`.

Interactive OpenAPI documentation is available at `http://localhost:3000/openapi`.
The raw OpenAPI JSON document is available at `http://localhost:3000/openapi/json`.

For mutations that need an acting user, send `x-user-id`. Local development defaults to user `1`; the initial migration seeds four assignable users. Replace the `actorId` helper in `project.routes.ts` with the application's authentication principal when auth is integrated.

## Commands

```bash
bun run typecheck
bun test
bun run db:generate
bun run db:migrate
```

## API

All project routes use `/api/projects` and the response envelopes from the frontend specification.

- Projects: list, detail, create, update, soft-delete, and status update
- Tasks: list, create, update, and delete
- Expenses: list and create
- Time logs: list and create with server-computed duration
- Invoices: list and create with generated invoice number
- Members: available-user list, assign, and remove
- Feed: global or project-filtered status activity
- Dashboard: computed task, budget, time, and invoice totals

List projects accepts `search`, `status`, and `include=compact|full`. Full nested records are returned by default.
