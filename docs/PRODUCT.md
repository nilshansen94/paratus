# Product brief

## Purpose
A shared household pantry/freezer inventory for tracking food and receiving configurable expiry reminders.

## Core user flows
1. A user signs in with Google and belongs to exactly one household.
2. The user scans a product barcode (or adds a product without barcode).
3. The backend looks up the barcode in the product cache/catalogue, then Open Food Facts. Found results are cached.
4. If found, show the product details for confirmation (admins may correct them). If not found, allow manual product creation without an image; the user chooses global (default) or household-private.
5. Add a stock batch with expiry date, storage location, and quantity (default: 1). Identical product + location + expiry date merges into the existing batch.
6. Storage location is mandatory. Remember the last-used location per device and preselect it next time.
7. To consume/remove stock, scan the barcode and choose the correct batch by expiry date (and location if needed); decrement quantity. At quantity 0, ask: delete the batch or keep it at 0 as a refill hint.
8. Stock overview: grouped by storage location first; sortable by expiry date or name; searchable; filterable by expiry status.
9. Move a single batch to another location. Deleting a location requires moving its stock to another location.
10. Household members see the same shared stock state.
11. Admins invite members via invite link and can remove members. Invite links are valid for 7 days and reusable until expiry. Members can leave. The last admin cannot be removed and can only leave or delete their profile when no other members remain (they may remove members first); the household is then deleted after explicit confirmation.
12. Each user configures up to 3 expiry reminder lead times (e.g. 30 and 14 days).
13. A user can delete their profile. Data they created stays in the household.

## Domain concepts
- Product: internal UUID; optional barcode; required name and unit (fixed list: g, kg, ml, l, pack); optional category; optional image metadata. Scope is `global` or `household`. Source is Open Food Facts (cached) or manual.
- Stock batch: one product at one household/location with a specific expiry date (MHD) and a whole-number quantity.
- Storage location: per household. Defaults: Pantry (Vorratskammer), Freezer (Gefrierer). Custom locations allowed.
- Household: shared inventory boundary and membership. A user belongs to exactly one.
- Roles: `admin` and `member`.
- Reminder preferences: per user (max 3 lead times). The last-used storage location is stored per device.

## Expiry status filters
- Expired: expiry date before today.
- Expiring soon: expires within 1 month (code constant, not per user).
- Long-lasting: everything else.

## Reminders
- Local notifications scheduled on the device, one bundled notification per day at 11:00 (e.g. "3 products expire soon").
- Max 3 lead times per user. Reconcile the schedule after stock, expiry, or preference changes.

## Users and data retention
- Deleting a profile removes personal data; products and stock they created remain in the household (creator reference anonymized).
- Removing a member does not remove their created data.

## MVP
In scope: Google login, household with invite link and roles, barcode scan with Open Food Facts lookup and manual product creation, multiple batches per product, storage locations, shared stock state with real-time updates, local expiry reminders, DE/EN UI.
Post-MVP: images (Google Drive), offline reads/caching, push notifications for other members' changes.
Never: shopping list, stock history/audit log.

## Product constraints
- A product may have multiple batches with different expiry dates, locations, and quantities.
- Product creation must not require an image.
- Barcode lookup is not guaranteed to find every product; manual entry is a first-class path.
- Expiry date is a calendar date, not a timestamp.
- Do not silently remove stock when a barcode matches multiple batches.
