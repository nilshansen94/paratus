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
Each view lives in `apps/paratus/src/app/features/<view>/` with a pure component, a single-file container, an (initially empty) service, Storybook stories and a Vitest spec. Run Storybook with `npx nx storybook paratus`; build with `npx nx build-storybook paratus`.

### Routing, layout and notifications
- Routes point directly at the single-file containers (`loadComponent`). `provideRouter` uses `withComponentInputBinding()` so `productId`/`mode` bind to container inputs.
- Guards (`core/guards.ts`): `guestGuard` (login), `householdSetupGuard`, `householdGuard`; state comes from `SessionService`. A `ShellContainer` adds the bottom tab bar for all screens behind the household guard.
- Pages are `app-page-header` + `ion-content` (+ optional `ion-footer`), so content scrolls only on overflow.
- Errors go through `NotificationService` (red `ion-toast` with close button); containers call `notifyOnError(service.error)`.
- Stock endpoints the frontend expects (`StockApi`, not yet implemented in the backend): `GET /api/v1/stock-batches[?productId]`, `GET /api/v1/storage-locations`, `GET /api/v1/products/:id`, `POST /api/v1/stock-batches`, `PATCH /api/v1/stock-batches/:id` (quantity and/or locationId), `DELETE /api/v1/stock-batches/:id`. Request schemas live in `libs/shared`.
