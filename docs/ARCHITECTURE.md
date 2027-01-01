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
- The device queries Open Food Facts (15 requests/minute per IP, so it must not run through the shared server IP) and the backend caches the result in PostgreSQL.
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
- GitHub Actions builds and tests ARM64-compatible images (see `docs/DEPLOYMENT.md`).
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

| Area              | Endpoints                                                                                                                                                                                                                                                                                                                                                                                                                                            |
|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Auth              | `POST /dev/sessions` (public, only with `AUTH_DEV_MODE=true`), `POST /auth/session-token` (public; needs the better-auth session cookie), `GET /auth/native-start` (public; starts Google sign-in in the system browser so the OAuth state cookie lives there), `GET /auth/native-callback` (public; redirects to the app deep link) and `POST /auth/native-token` (public; one-time token → bearer token), `GET /me` (user), `GET /health` (public) |
| Households        | `POST /households` (user; creator becomes admin, no locations are created), `GET /households/current`, `PATCH /households/current` (admin), `DELETE /households/current` (admin, only if no other member)                                                                                                                                                                                                                                            |
| Members           | `GET /members`, `PATCH /members/:id` (admin, role), `DELETE /members/:id` (admin), `POST /members/leave`                                                                                                                                                                                                                                                                                                                                             |
| Invites           | `POST /invites` (admin; returns the valid invite or creates one valid 7 days), `POST /invites/:token/accept` (user without household; `404` unknown, `410` expired)                                                                                                                                                                                                                                                                                  |
| Storage locations | `GET`, `POST`, `PATCH /:id` (admin), `DELETE /:id?targetLocationId=` (admin; stock is moved and merged in one transaction; the last location cannot be deleted)                                                                                                                                                                                                                                                                                      |
| Products          | `GET ?search=&barcode=`, `GET /lookup?barcode=` (database only, `404` if unknown), `POST /off` (stores Open Food Facts data fetched by the client as a global product; an already visible product with the barcode is returned unchanged), `GET /:id`, `POST` (manual, always `household`), `PATCH /:id` and `DELETE /:id` (admin; delete is rejected with `409` while stock exists)                                                                 |
| Stock             | `GET /stock-batches[?productId]`, `POST` (merges via `INSERT ... ON CONFLICT`), `PATCH /:id` (quantity and/or `locationId`, merging at the target), `DELETE /:id`                                                                                                                                                                                                                                                                                    |

- Last-admin rule: membership changes lock the household row (`SELECT ... FOR UPDATE`). The last admin can neither be demoted nor leave while other members remain; the last remaining member leaving deletes the household.
- Data of other households (including household-private products) answers `404`.
- There are no default locations; the app sends the creator to the location page right after household creation, and the stock-add page asks to create one if none exists.
- Schema: TypeORM migrations only (`apps/backend/src/database`), run on start; `synchronize` is off.

### Configuration (environment variables)

| Variable            | Purpose                                                                                                                                                 |
|---------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|
| `DATABASE_URL`      | PostgreSQL connection, e.g. `postgres://USER:PASSWORD@HOST:5432/paratus`                                                                                |
| `AUTH_DEV_MODE`     | `true` enables `POST /dev/sessions` (never in production)                                                                                               |
| `BETTER_AUTH_SECRET` | Signing/encryption secret, at least 32 characters, e.g. `openssl rand -base64 32` |
| `BETTER_AUTH_URL`   | Public origin of the app as seen by the browser, e.g. `http://localhost:4200` locally |
| `AUTH_TRUSTED_ORIGINS` | Comma-separated origins allowed to call `/api/auth`, e.g. `http://localhost:4200` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth client of type "Web application" (required unless `AUTH_DEV_MODE=true`) |
| `PORT`              | HTTP port (default `3000`)                                                                                                                              |
| `DATABASE_URL_TEST` | Throwaway database for the backend integration tests (`apps/backend/src/app/api.spec.ts`; the `public` schema is dropped on each run; skipped if unset) |

An external SSD for the database is recommended on the Raspberry Pi (microSD wear).

### Google sign-in (better-auth)

better-auth is mounted at `/api/auth/*` (outside `/api/v1`) with the Google provider and the `bearer` and `oneTimeToken` plugins only; it uses the `users`, `sessions`, `accounts` and `verifications` tables (migration `BetterAuth1764100000000`). OAuth tokens are stored encrypted. The API accepts only `Authorization: Bearer`; cookies are never accepted on `/api/v1`.

Browser/redirect flow (implemented): the login page calls `POST /api/auth/sign-in/social` and navigates to Google; Google returns to `/api/auth/callback/google`, better-auth sets a session cookie and redirects to `/auth/callback`, which calls `POST /api/v1/auth/session-token` and keeps the returned bearer token (`TokenStore`: Keychain/Keystore on devices, local storage in the browser). The token is restored on app start (`AuthSession.restore`).

Native flow (Android/iOS): the system browser (`@capacitor/browser`) cannot hand its cookie to the WebView, so `NativeSignIn` starts `POST /api/auth/sign-in/social` with `callbackURL=<apiBaseUrl>/api/v1/auth/native-callback`. After Google, the backend reads the session cookie, creates a one-time token (valid 1 minute, single use) and redirects to the deep link `com.paratus.app://auth/callback?token=…` (or `?error=…`; the redirect comes from the controller, so the scheme is not a trusted origin). The app receives it via `@capacitor/app` (`appUrlOpen`), closes the browser and exchanges the token with `POST /api/v1/auth/native-token` for the bearer token. The URL scheme is registered in `AndroidManifest.xml` and `Info.plist`. Native Google sign-in with an ID token (Android/iOS clients) is not implemented.

Local setup: put the variables above in `.env` (git-ignored; Nx loads it) and start `nx serve backend` and `nx serve paratus`. In the Google Cloud Console create an OAuth client "Web application" with
- authorized JavaScript origin `http://localhost:4200`,
- authorized redirect URI `http://localhost:4200/api/auth/callback/google` (the dev proxy forwards `/api` to the backend on port 3000).

The OAuth consent screen needs the scopes `openid`, `email`, `profile` and, while in "Testing", your Google account as test user. For production add the HTTPS origin and `https://<domain>/api/auth/callback/google`.

### Expiry reminders

Lead times are stored per user (`users.reminder_lead_times`, `NULL` = default `[7]`) and served by `GET`/`PUT /api/v1/me/reminders`. On the device `ReminderReconciler` loads stock and lead times, computes one bundled reminder per day with the pure `planReminders` (`libs/shared`, 60-day horizon, stays below the iOS limit of 64 pending notifications) and hands them to `LocalReminderScheduler` (`@capacitor/local-notifications`, ids derived from the date, about 11:00 local time, no exact alarms). The OS fires them while the app is closed. It reruns on sign-in, app resume, language change and after stock or preference changes; sign-out cancels all. Notification text is fixed at scheduling time, so changes by other members appear after the next app start. Permission is requested on first scheduling; the reminders page hints when it is denied.

Not yet implemented: WebSocket events, profile deletion.
