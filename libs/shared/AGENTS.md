# Shared library instructions

- This is the only shared Nx library.
- Keep it framework-agnostic and safe to import from both Angular and NestJS.
- Put shared interfaces/types, API request/response contracts, enums, constants, and pure utility functions here.
- Do not import Angular, Ionic, Capacitor, NestJS, TypeORM, browser APIs, Node-only APIs, or platform plugins.
- Do not put services, components, database models, ORM decorators, HTTP clients, or side effects here.
- Prefer stable domain names and explicit types. Keep API contracts versionable.
- Export public types through the library's public entry point and avoid deep imports.
- Add unit tests for non-trivial pure utilities.
