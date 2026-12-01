# Mobile app instructions

- Stack: Angular + Ionic + Capacitor, targeting Android and iOS.
- Follow the root Angular rules strictly: pure presentational components; single-file containers; signal-based inputs; outputs for user events.
- A container injects a service, reads its signals, and passes values to child components. Keep container logic minimal.
- Presentational components must not inject services or perform HTTP, storage, navigation, notification, or other side effects.
- Put API calls, local preferences (including last-used storage location), local database access, and notification scheduling behind injectable services.
- Use the camera barcode-scanning integration through a service. Support common retail formats including EAN-13, EAN-8, and UPC where supported.
- After scanning, ask the backend for product data (Open Food Facts lookup is backend-owned). If not found, show a manual product form; an image is optional.
- Adding stock requires expiry date, storage location, and quantity. Default quantity to 1 and preselect the last-used location.
- Removing stock by barcode must handle multiple batches: show expiry date/location/quantity choices before removal.
- Schedule configurable local expiry reminders on the device. Reconcile scheduled reminders when stock, expiry dates, or reminder settings change.
- Treat household inventory as shared server data, not device-local truth. Clearly handle loading, offline, sync, and error states.
- Keep platform-specific code behind services/adapters. Do not put native plugin calls in presentational components.
- Use accessible controls, clear date/quantity validation, and timezone-safe date-only handling for expiry dates.
