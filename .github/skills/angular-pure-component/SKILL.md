---
name: angular-pure-component
description: Create or refactor Angular/Ionic UI in apps/paratus using the pure presentational component plus single-file container pattern. Use when adding pages, components, or when a component injects services or does side effects.
---

# Angular pure component pattern

Rules come from the root `AGENTS.md` ("Angular rules") and `apps/paratus/AGENTS.md`. This skill is the procedure.

## Steps
1. **Service/facade first**: Put HTTP, storage, native plugins, notifications, and navigation in an injectable service that exposes signals.
2. **Presentational component** (pure):
   - Standalone, `ChangeDetectionStrategy.OnPush`.
   - Data in via `input()` / `input.required()`; events out via `output()`.
   - No `inject()`, no constructor services, no HTTP, storage, router, or plugin calls.
   - Template and logic may live in separate files.
3. **Container component** (single file):
   - Inline `template` and `styles`.
   - Injects the facade/service, reads its signals, passes values to children, handles outputs by calling the service.
   - Minimal orchestration only; no business rules.
4. **Texts**: Use `ngx-translate` keys (EN and DE). No hardcoded strings.
5. **States**: Show loading, empty, error, and offline states.
6. **Accessibility and dates**: Labelled controls; expiry dates are `YYYY-MM-DD` strings, never timestamps or timezone-shifted.
7. **Tests**: Vitest tests for presentational components (inputs/outputs) and for service logic.

## Done when
- No presentational component imports a service, `HttpClient`, `Router`, or a Capacitor plugin.
- Containers are single-file and contain no business logic.
- Lint and tests pass for `apps/paratus`.
