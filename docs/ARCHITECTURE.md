# Architecture notes

## Workspace
Nx monorepo:
- `apps/paratus`: Angular + Ionic + Capacitor.
- `apps/backend`: NestJS backend.
- `libs/shared`: the single shared library for framework-neutral contracts and pure utilities.

## Runtime
- PostgreSQL is the source of truth for users, households, memberships, products, stock batches, locations, and relevant metadata. Schema changes only via TypeORM migrations (`synchronize` forbidden).
- NestJS exposes a versioned REST API (`/api/v1`) validated with zod, and household-scoped real-time events (WebSockets/Socket.IO).
- Auth: better-auth with Google OAuth; the mobile app uses bearer tokens.
- Angular containers call injectable facades/services; presentational components remain pure.
- Backend integrates with Open Food Facts and caches results in PostgreSQL.
- Optional (post-MVP) user-uploaded images may be stored in a household-shared Google Drive location. PostgreSQL stores Drive file IDs and metadata only. Product images are not required.
- Capacitor local notifications handle on-device expiry reminders. Push notifications for other members' changes are post-MVP.

## Data and synchronization
- Persist changes in PostgreSQL before broadcasting household events.
- WebSocket events are hints, not durable history. On reconnect/app resume, clients reconcile with the API.
- Use transactions and concurrency control for stock batch updates. Merging on (product, location, expiry date) must be enforced by a unique constraint.
- Offline is read-only and post-MVP. No offline write queue.
- Store expiry dates as `YYYY-MM-DD` date-only values across API boundaries.

## Deployment
- Raspberry Pi 5, currently using microSD, reachable over HTTPS.
- Containerize the API and database and deploy with Podman Quadlet/systemd.
- GitHub Actions builds and tests ARM64-compatible images.
- Build ARM64-compatible images.
- Keep PostgreSQL data persistent; monitor disk usage. Backups are out of scope for now.
- Keep secrets in deployment-managed environment/secret files, not in the repository.

## Frontend features

Each view lives in `apps/paratus/src/app/features/<view>/` with a pure component, a single-file container, a service, Storybook stories and a Vitest spec. Run Storybook with `npx nx storybook paratus`; build with `npx nx build-storybook paratus`.

### Routing, layout and notifications
- Routes point directly at the single-file containers (`loadComponent`). `provideRouter` uses `withComponentInputBinding()` so `productId`/`mode` bind to container inputs.
- Guards (`core/guards.ts`): `guestGuard` (login), `householdSetupGuard`, `householdGuard`; state comes from `SessionService`. A `ShellContainer` adds the bottom tab bar for all screens behind the household guard.
- Pages are `app-page-header` + `ion-content` (+ optional `ion-footer`), so content scrolls only on overflow.
- Errors go through `NotificationService` (red `ion-toast` with close button); containers call `notifyOnError(service.error)`.
- API clients (`core/stock-api.ts`, `core/household-api.ts`, `core/product-api.ts`) validate responses with the shared zod schemas; `core/auth.interceptor.ts` adds the bearer token and returns to the login on `401`; `errorKeyOf` maps HTTP status to an error translation key.
- The dev server proxies `/api` to `http://localhost:3000` (`apps/paratus/proxy.conf.json`).

## Backend API (`/api/v1`)

Every route requires a bearer token and, unless noted, household membership (`@Access('public' | 'user' | 'member' | 'admin')`, enforced by the global `AuthGuard`). Bodies/queries are validated with the zod schemas of `libs/shared`.

| Area              | Endpoints                                                                                                                                                                                                         |
|-------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Auth              | `POST /dev/sessions` (public, only with `AUTH_DEV_MODE=true`; placeholder for Google sign-in), `GET /me` (user), `GET /health` (public)                                                                           |
| Households        | `POST /households` (user; creator becomes admin, default locations Pantry/Freezer), `GET /households/current`, `PATCH /households/current` (admin), `DELETE /households/current` (admin, only if no other member) |
| Members           | `GET /members`, `PATCH /members/:id` (admin, role), `DELETE /members/:id` (admin), `POST /members/leave`                                                                                                          |
| Invites           | `POST /invites` (admin; returns the valid invite or creates one valid 7 days), `POST /invites/:token/accept` (user without household; `404` unknown, `410` expired)                                               |
| Storage locations | `GET`, `POST`, `PATCH /:id` (admin), `DELETE /:id?targetLocationId=` (admin; stock is moved and merged in one transaction; the last location cannot be deleted)                                                   |
| Products          | `GET ?search=&barcode=`, `GET /:id`, `POST` (global by default or `household`), `PATCH /:id` and `DELETE /:id` (admin; delete is rejected with `409` while stock exists)                                          |
| Stock             | `GET /stock-batches[?productId]`, `POST` (merges via `INSERT ... ON CONFLICT`), `PATCH /:id` (quantity and/or `locationId`, merging at the target), `DELETE /:id`                                                 |

- Last-admin rule: membership changes lock the household row (`SELECT ... FOR UPDATE`). The last admin can neither be demoted nor leave while other members remain; the last remaining member leaving deletes the household.
- Data of other households (including household-private products) answers `404`.
- Default location names are stored in English; users can rename them.
- Schema: TypeORM migrations only (`apps/backend/src/database`), run on start; `synchronize` is off.

### Configuration (environment variables)

| Variable            | Purpose                                                                                                                                                 |
|---------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|
| `DATABASE_URL`      | PostgreSQL connection, e.g. `postgres://USER:PASSWORD@HOST:5432/paratus`                                                                                |
| `AUTH_DEV_MODE`     | `true` enables `POST /dev/sessions` (never in production)                                                                                               |
| `PORT`              | HTTP port (default `3000`)                                                                                                                              |
| `DATABASE_URL_TEST` | Throwaway database for the backend integration tests (`apps/backend/src/app/api.spec.ts`; the `public` schema is dropped on each run; skipped if unset) |

An external SSD for the database is recommended on the Raspberry Pi (microSD wear).

Not yet implemented: Google sign-in (better-auth), WebSocket events, Open Food Facts lookup, reminders, profile deletion.
