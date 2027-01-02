# Agent instructions

## Project
- Build a family food-inventory app for Android and iOS.
- Use an Nx monorepo with Angular/Ionic/Capacitor frontend, NestJS backend, and exactly one shared library: `libs/shared`.
- Keep changes focused. Follow existing Nx conventions. Do not create new or rename existing nx projects.

## Architecture

- Frontend communicates with the backend API; do not call Google Drive directly from UI components. Open Food Facts is queried by the device (never from UI components, only via a core service) because its rate limit of 15 requests/minute applies per IP; the backend stores the result.
- Backend owns persistence, authorization, integrations, validation, and business rules.
- `libs/shared` contains framework-agnostic interfaces, API contracts, enums, and pure utilities only. No Angular or NestJS dependencies.
- Prefer explicit types and small, cohesive modules. Avoid `any`, duplicated contracts, and unnecessary abstractions.
- when adding npm dependencies, make sure that they are commonly used and actively maintained
- Use TypeScript in strict mode.
- Validate with zod; share schemas/contracts via `libs/shared` so frontend and backend use the same definitions.
- Version the REST API (`/api/v1/...`). No Swagger/OpenAPI required.
- Authentication: Google OAuth only (better-auth). Mobile uses bearer tokens, not cookies. Google Drive is used only for optional images, not for login data.
- Database: TypeORM with migrations only. `synchronize` is forbidden.
- Tests: Vitest for unit/integration tests, Playwright for E2E. No minimum coverage.
- UI languages: English and German via `ngx-translate`. No hardcoded UI strings.
- Barcode scanning: `@capacitor-mlkit/barcode-scanning`, wrapped in a service.
- Keep the UI simple; use Ionic defaults (adaptive iOS/MD styling).

## Angular rules
- Use the pure-component / container-component pattern.
- Presentational components are pure: no service injection, HTTP, storage access, router side effects, or other impure work.
- Containers are single-file Angular components (inline template and styles). They inject the required facade/service and contain minimal orchestration only.
- Containers pass data to presentational components using signal-based inputs; child events flow back through outputs.
- Put HTTP, persistence, notifications, and other side effects in injectable services/facades.
- Prefer Angular signals for local UI state. Keep business rules out of templates and components.
- Do not add services to presentational components.

## Product rules

- Product catalogue data comes from Open Food Facts when a barcode is scanned: the backend checks its database first (404 if unknown), then the client asks Open Food Facts (max. 15 requests/minute, enforced client-side regardless of HTTP 429) and sends the result to the backend, which trusts and stores it as a global product.
- If no product is found, allow manual product creation without an image.
- Every product has an internal UUID. A barcode is optional (products without barcode are allowed).
- Manually created products are always household-private, never global. Only household admins may correct product data. Correcting a global (Open Food Facts) product creates a household-private copy with source `override`; global records are never edited by households.
- Product requires name and unit. Categories are user-created, flat, household-scoped and separate from the Open Food Facts category; admins and members may manage and assign them. The stock list shows category folders first, then uncategorized products; a folder opens the same list filtered to it. Folder totals: kg/l (1 l = 1 kg), or the pack count for pack-only categories. Quantity is a whole number (integer). Units are a fixed list: `g`, `kg`, `ml`, `l`, `pack` (UI: Packung).
- A stock entry always has a storage location, an expiry date (MHD), and a quantity.
- Stock entries with the same product, location, and expiry date are merged into one entry.
- Remember the last selected storage location per device and use it as the next-entry default.
- The same product may have multiple stock entries with different expiry dates or storage locations.
- Removing stock by barcode must let the user select the matching expiry-date entry before decrementing/removing its quantity.
- When quantity reaches 0, ask whether to delete the entry or keep it at 0 (visible "refill" hint). No shopping list. No history/audit log.
- A user belongs to exactly one household. Roles: `admin` and `member`. The last admin can only leave or delete their profile when no other members remain (they may remove members first); the household is then deleted after explicit confirmation. Members join via invite link, valid 7 days, reusable until expiry.
- "Expiring soon" means expiring within 1 month; the threshold is a code constant, not a per-user setting.
- New households have no storage locations; after creating a household the user is sent to create the first one, and stock cannot be added before. Households can add custom locations; deleting a location requires moving its stock to another location. Single stock entries can be moved to another location.
- Expiry reminders: per user, max 3 lead times, at most one bundled local notification per day at 11:00.
- Data created by a user stays in the household when that user is removed or deletes their account.
- MVP scope: see `docs/PRODUCT.md`. Images, offline writes, and push notifications are post-MVP.

## Delivery
- Offline is read-only (post-MVP). Do not implement offline write queues. Scanning requires a connection.
- CI: GitHub Actions builds and tests ARM64 images.
- Add or update tests for business rules and synchronization-sensitive behavior.
- Never commit secrets, OAuth tokens, credentials, or real user data.
- Document configuration using environment-variable names and example placeholders only.
- Deploy as containers on Raspberry Pi 5 using Podman Quadlet/systemd units. Build/test ARM64 images.
- The Pi currently boots from microSD: keep database writes and logs controlled, and document that an external SSD is recommended for durable database storage.

## Working method
1. Read this file and the nearest scoped `AGENTS.md` before changing code.
2. Inspect existing code and tests; do not assume files or scripts exist.
3. Implement the smallest complete vertical slice.
4. Run relevant lint, typecheck, and tests; report anything not run.
5. Update docs when behavior, API contracts, or deployment changes.
