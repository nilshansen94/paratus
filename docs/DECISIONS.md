# Architecture decisions

## 1. Backend is the source of truth
PostgreSQL on the Raspberry Pi stores structured app data. Google Drive is not used as a database.

## 2. Family sharing
Household membership and authorization are enforced by NestJS. WebSockets notify connected members of committed changes; reconnect always triggers reconciliation.

## 3. Images
Images are optional. Manual product creation works without an image. If user-uploaded images are enabled, Google Drive can store the binary files while PostgreSQL stores file IDs and metadata. Drive access must remain permission-controlled; do not use public links by default.

## 4. Expiry reminders
Reminder lead times are configurable and may contain multiple values. Local notifications are scheduled per device. Reconcile schedules after inventory or preference changes. Consider push delivery separately if reminders must arrive when the app has not recently run.

## 5. Raspberry Pi deployment
Use ARM64 container images and Quadlet units. PostgreSQL persistence, backups, HTTPS, secret handling, and microSD write endurance are deployment requirements.
