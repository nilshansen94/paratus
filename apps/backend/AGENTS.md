# Backend instructions

- Stack: NestJS, TypeScript, PostgreSQL, typeORM, better-auth
- Organize by domain modules, e.g. auth, households, members, products, stock, reminders, and integrations.
- The API is the source of truth for household inventory and authorization.
- Validate all incoming requests. Enforce household membership and role permissions server-side on every household-scoped operation.
- Model product catalogue records separately from stock entries/batches. A product can have many stock entries with different expiry dates and locations.
- Store expiry dates as date-only values; do not introduce timezone shifts.
- Keep Open Food Facts integration in a backend provider/service. Handle not-found, incomplete data, timeouts, and rate limits. Manual product creation must work without an image.
- Keep Google OAuth and Drive integration in backend services. Encrypt refresh tokens at rest; never expose client secrets or refresh tokens to the mobile app.
- If user-uploaded images are supported, store image metadata and Drive file references in PostgreSQL; do not make images mandatory for product creation. Do not assume a Drive file is publicly accessible.
- Use database transactions for stock changes and membership changes. Prevent lost updates with transactions/versioning or another explicit concurrency strategy.
- Use WebSockets (e.g. Socket.IO) for household change events. Persist first, then emit; clients must also refetch/reconcile after reconnect because events are not durable.
- Do not rely on WebSockets for expiry reminders. Reminder delivery is a separate device/push concern.
- Add authorization, validation, and domain tests for household access, stock add/remove, and concurrent updates.
- Expose health/readiness endpoints without leaking secrets or internal configuration.
