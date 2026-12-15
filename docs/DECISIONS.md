# Architecture decisions

## 1. Backend is the source of truth
PostgreSQL on the Raspberry Pi stores structured app data. Google Drive is not used as a database.

## 2. Family sharing
Household membership and authorization are enforced by NestJS. WebSockets notify connected members of committed changes; reconnect always triggers reconciliation.

## 3. Images
Images are optional. Manual product creation works without an image. If user-uploaded images are enabled, Google Drive can store the binary files while PostgreSQL stores file IDs and metadata. Drive access must remain permission-controlled; do not use public links by default.

## 4. Expiry reminders

Reminder lead times are configurable and may contain multiple values. Local notifications are scheduled per device. Reconcile schedules after inventory or preference changes. Reminders are scheduled up to 60 days ahead with OS-level local notifications, so they fire while the app is closed; the app has to be opened occasionally to extend the schedule and pick up changes by other members. Push delivery is deferred and can be added if this is not enough.

## 5. Raspberry Pi deployment
Use ARM64 container images and Quadlet units. PostgreSQL persistence, HTTPS, secret handling, and microSD write endurance are deployment requirements.

## 6. Tech choices
Google OAuth only (better-auth), bearer tokens for mobile. zod validation. Versioned API (`/api/v1`), no Swagger. TypeORM migrations only. Vitest + Playwright. ngx-translate (EN/DE). `@capacitor-mlkit/barcode-scanning`.

## 7. Data ownership

One household per user. Products/stock created by a member stay in the household when the member is removed or deletes their profile; creator reference is anonymized. The last admin can only leave or delete their profile when no other members remain; the household is then deleted. Admins may remove other members. Products from Open Food Facts are global, manual products are always household-private; only admins may correct product data. Backups are out of scope for now.

## 8. Scope
No shopping list, no stock history. Offline writes, images, and push are post-MVP.

## 9. Frontend UI foundation
Ionic (standalone, root `@ionic/angular` entry) and `@ngx-translate/core` with bundled JSON (`src/app/i18n/{en,de}.json`). The translate pipe is allowed in pure components; domain data (products, locations, members, …) enters only via inputs. View-model types are zod schemas in `libs/shared/src/lib/domain`.

## 10. Open Food Facts access

Open Food Facts allows 15 product requests per minute and IP. A backend lookup would share one IP for all users, so the app queries Open Food Facts itself behind a client-side limiter (hard cap of 15/minute, persisted across restarts, failed requests count) and sends the result to the backend, which trusts it. Consequence: the backend cannot verify Open Food Facts data.
