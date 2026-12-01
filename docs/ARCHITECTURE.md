# Architecture notes

## Workspace
Nx monorepo:
- `apps/paratus`: Angular + Ionic + Capacitor.
- `apps/backend`: NestJS backend.
- `libs/shared`: the single shared library for framework-neutral contracts and pure utilities.

## Runtime
- PostgreSQL is the source of truth for users, households, memberships, products, stock batches, locations, and relevant metadata.
- NestJS exposes a REST API and household-scoped real-time events (WebSockets/Socket.IO).
- Angular containers call injectable facades/services; presentational components remain pure.
- Backend integrates with Open Food Facts.
- Optional user-uploaded images may be stored in a household-shared Google Drive location. PostgreSQL stores Drive file IDs and metadata only. Product images are not required.
- Capacitor local notifications handle on-device expiry reminders. Push notifications for server-originated events are a separate optional capability.

## Data and synchronization
- Persist changes in PostgreSQL before broadcasting household events.
- WebSocket events are hints, not durable history. On reconnect/app resume, clients reconcile with the API.
- Use transactions and concurrency control for stock batch updates.
- Support offline reads where practical; queue writes only with explicit conflict/idempotency handling.
- Store expiry dates as `YYYY-MM-DD` date-only values across API boundaries.

## Deployment
- Raspberry Pi 5, currently using microSD, reachable over HTTPS.
- Containerize the API and database and deploy with Podman Quadlet/systemd.
- Build ARM64-compatible images.
- Keep PostgreSQL data persistent; configure automated off-device backups and monitor disk usage.
- Keep secrets in deployment-managed environment/secret files, not in the repository.
