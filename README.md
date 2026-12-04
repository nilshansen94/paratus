# Paratus

This is an attempt to vibe program an application to track your food stock.

## Storybook
`npx nx storybook paratus` starts the component stories (locale switch in the toolbar).

## Barcode scanning

Scanning uses `@capacitor-mlkit/barcode-scanning` and only works in the native Android/iOS app; in the browser the barcode is entered manually. After adding the native platforms (`npx cap add android|ios`):

- iOS: add `NSCameraUsageDescription` to `Info.plist`.
- Android: the plugin uses Google's code scanner module, which the app installs on demand (Google Play services required); add the camera permission only if you switch to the camera-based scanner.

Open Food Facts is queried by the device with a hard limit of 15 requests per minute (see `docs/DECISIONS.md`). No backend configuration is needed for it.
