---
name: new-feature-slice
description: Implement a new feature as a complete vertical slice across libs/shared, apps/backend and apps/paratus. Use when adding or changing user-facing functionality, API endpoints, or stock/household/product behavior.
---

# New feature slice

Read `AGENTS.md`, the nearest scoped `AGENTS.md`, and `docs/PRODUCT.md` first. Do not restate domain rules here; follow them from those files.

## Order of work
1. **Clarify**: Confirm the rule in `docs/PRODUCT.md`. If it is missing or ambiguous, ask the user before coding.
2. **Contract** (`libs/shared`): Add zod schemas, inferred types, enums, and pure helpers. Export via the public entry point. Add Vitest tests for non-trivial helpers.
3. **Database** (`apps/backend`): Add a TypeORM migration. Never use `synchronize`.
4. **Backend**: Add or extend the domain module (controller, service, entity). Validate input with the shared zod schema, enforce household membership/role server-side, use transactions for stock and membership changes, persist before emitting WebSocket events. Add authorization, validation, and domain tests.
5. **Mobile** (`apps/paratus`): Add an injectable service/facade (HTTP, signals), a single-file container, and pure presentational components. Use the `angular-pure-component` skill.
6. **i18n**: Add every new UI string to both EN and DE `ngx-translate` files.
7. **Docs**: Update `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, or `docs/DECISIONS.md` if behavior, contracts, or deployment changed.

## Done when
- `nx lint`, typecheck, and tests pass for affected projects (`nx affected -t lint test`); report anything not run.
- No `any`, no duplicated contracts, no new Nx projects.
- The slice works end to end and is the smallest complete version of the feature.
