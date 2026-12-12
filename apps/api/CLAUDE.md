# CLAUDE.md — @acenz/api

## Read the architecture first

**Before writing or changing any file under `apps/api/src/`, read the "Architecture" section of
[`apps/api/README.md`](README.md).** It is the first section of that file. Do this before
planning, before creating a file and before editing an existing one — not afterwards as a check.

If a change you are about to make does not fit that architecture, stop and say so instead of
inventing a variation.

## The layer chain

```
routes/ → middlewares/ → controllers/ → services/ → repositories/ → db/entities/
```

One direction only. No layer calls upwards, no layer is skipped.

| Folder          | Holds                                                   | Suffix                       |
| --------------- | ------------------------------------------------------- | ---------------------------- |
| `routes/`       | paths, verbs, middleware wiring. No logic.              | `auth.routes.ts`             |
| `middlewares/`  | cross-cutting: auth guard, body parsing, error mapping  | `require-auth.middleware.ts` |
| `controllers/`  | validate (Zod from `@acenz/shared`) → one service → DTO | `auth.controller.ts`         |
| `services/`     | business rules. No express, no TypeORM.                 | `auth.service.ts`            |
| `repositories/` | the only place TypeORM queries are written              | `user.repository.ts`         |
| `db/entities/`  | TypeORM table mappings                                  | `User.ts` (PascalCase)       |
| `utils/`        | pure functions: no business rules, no DB, no env reads  | `password.ts`                |
| `constants/`    | API-internal constant values only                       | `auth.constants.ts`          |

## Hard rules

- **A controller must never import a repository, an entity, or `typeorm`.** It calls a service.
- **A service must never import express, `typeorm`, or an entity as a value.** It imports its
  repositories directly; its tests replace them with `vi.mock(...)`, so no Postgres.
- **A route must never import a service or repository.** It wires middleware to a controller.
- **TypeORM queries exist only in `repositories/`.** Nowhere else calls `getRepository`.
- **Entities stay in `apps/api/src/db/entities`** and are never imported from `shared` or `web`.
- **Every layer file exports a ready-to-use instance** (`export const authService = { ... }`)
  and the layer above imports it. No `create*(deps)` factories, no wiring in `index.ts`.
  `createApp()` takes no arguments.
- **Importing a module never connects to the database.** Every repository function starts with
  `await ensureInitialized()`. `db/data-source.ts` exports exactly one `DataSource` (TypeORM CLI).
- **Tests mock modules, not parameters:** `vi.mock("<module>")` for a service's repositories or a
  route's services; route tests use `createApp()` + `supertest`. `vitest.config.ts` supplies `env`.
- **HTTP-contract constants go in `packages/shared`, not `src/constants/`.** If the web app
  reads it (error codes, status maps), `shared` owns it. `src/constants/` is API-internal only.
- **A new endpoint follows the 8 steps** in README "Adding an endpoint", in that order, and
  lands with a service unit test plus a `supertest` route test.

## Known exceptions

None. Both the login chain and the health chain follow the architecture; copy either.
