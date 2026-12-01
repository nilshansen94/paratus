# Agent instructions

## Project
- Build a family food-inventory app for Android and iOS.
- Use an Nx monorepo with Angular/Ionic/Capacitor frontend, NestJS backend, and exactly one shared library: `libs/shared`.
- Keep changes focused. Follow existing Nx conventions. Do not create new or rename existing nx projects.

## Architecture
- Frontend communicates with the backend API; do not call Open Food Facts or Google Drive directly from UI components.
- Backend owns persistence, authorization, integrations, validation, and business rules.
- `libs/shared` contains framework-agnostic interfaces, API contracts, enums, and pure utilities only. No Angular or NestJS dependencies.
- Prefer explicit types and small, cohesive modules. Avoid `any`, duplicated contracts, and unnecessary abstractions.
- when adding npm dependencies, make sure that they are commonly used and actively maintained
- Use TypeScript in strict mode.

## Angular rules
- Use the pure-component / container-component pattern.
- Presentational components are pure: no service injection, HTTP, storage access, router side effects, or other impure work.
- Containers are single-file Angular components (inline template and styles). They inject the required facade/service and contain minimal orchestration only.
- Containers pass data to presentational components using signal-based inputs; child events flow back through outputs.
- Put HTTP, persistence, notifications, and other side effects in injectable services/facades.
- Prefer Angular signals for local UI state. Keep business rules out of templates and components.
- Do not add services to presentational components.

## Product rules
- Product catalogue data comes from Open Food Facts when a barcode is scanned.
- If no product is found, allow manual product creation without an image.
- A stock entry always has a storage location, an expiry date, and a quantity.
- Remember the last selected storage location and use it as the next-entry default.
- The same product may have multiple stock entries with different expiry dates or storage locations.
- Removing stock by barcode must let the user select the matching expiry-date entry before decrementing/removing its quantity.
- Expiry reminders support multiple configurable lead times (for example, 30 and 14 days).
- Household inventory is shared between household members. Members can be invited/added and removed.

## Delivery
- Keep the app usable offline where practical; queue/retry safe writes if offline support is implemented.
- Add or update tests for business rules and synchronization-sensitive behavior.
- Never commit secrets, OAuth tokens, credentials, or real user data.
- Document configuration using environment-variable names and example placeholders only.
- Deploy as containers on Raspberry Pi 5 using Podman Quadlet/systemd units. Build/test ARM64 images.
- The Pi currently boots from microSD: keep database writes and logs controlled, configure backups, and document that an external SSD is recommended for durable database storage.

## Working method
1. Read this file and the nearest scoped `AGENTS.md` before changing code.
2. Inspect existing code and tests; do not assume files or scripts exist.
3. Implement the smallest complete vertical slice.
4. Run relevant lint, typecheck, and tests; report anything not run.
5. Update docs when behavior, API contracts, or deployment changes.
