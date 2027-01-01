# Product brief

## Purpose
A shared household pantry/freezer inventory for tracking food and receiving configurable expiry reminders.

## Core user flows
1. A user signs in with Google and belongs to exactly one household.
2. The user scans a product barcode (or adds a product without barcode).
3. The backend looks up the barcode in its product catalogue (database only). If unknown, the app asks Open Food Facts directly (at most 15 requests per minute per device; the scan page shows "No more than 15 scans per minute" while it waits) and sends the result to the backend, which stores it as a global product. Removing stock never queries Open Food Facts.
4. If found, show the product details for confirmation (admins may correct them). If not found, allow manual product creation without an image; manual products are always household-private.
5. Add a stock batch with expiry date, storage location, and quantity (default: 1). Identical product + location + expiry date merges into the existing batch.
6. Storage location is mandatory. Remember the last-used location per device and preselect it next time.
7. To consume/remove stock, scan the barcode and choose the correct batch by expiry date (and location if needed); decrement quantity. At quantity 0, ask: delete the batch or keep it at 0 as a refill hint.
8. Stock overview: one row per product with total quantity and a status dot (red = a batch is expired, yellow = a batch expires soon, green = ok). Searchable; sort and filter (by expiry status) are icon buttons next to the search bar that open a dropdown. A single floating action button expands to + (add) and − (remove); both open the scan page (`/scan?mode=add|remove`). In add mode, "without barcode" opens the manual product form; in remove mode, "choose from stock" returns to the overview.
9. Tapping a product opens the product detail view: Open Food Facts details, all batches with expiry date and location, +/− per batch without scanning (at 0: delete or keep, but only if no other batch holds stock; otherwise the batch is deleted without asking). Deleting the last batch of a product returns to the overview; the backend then also removes household-private products (global products stay), moving a batch to another location, and "Add stock". Deleting a storage location requires moving its stock to another location (single batches are moved in the detail view, not in the location list).
10. Household members see the same shared stock state.
11. Admins invite members via invite link and can remove members. Invite links are valid for 7 days and reusable until expiry. Members can leave. The last admin cannot be removed and can only leave or delete their profile when no other members remain (they may remove members first); the household is then deleted after explicit confirmation.
12. Each user configures up to 3 expiry reminder lead times (e.g. 30 and 14 days).
13. A user can delete their profile. Data they created stays in the household.

## Domain concepts

- Product: internal UUID; optional barcode; required name and unit (fixed list: g, kg, ml, l, pack); an `amount` (content of one package in that unit, e.g. 450 for 450 g; required for manual products unless the unit is `pack`, parsed from the Open Food Facts quantity text otherwise); optional category; optional Open Food Facts details including the front image URL (https only, hotlinked, shown in the detail view; no upload). Scope is `global` (Open Food Facts) or `household` (manual or override). Source is `open-food-facts` (cached), `manual` or `override`. When an admin corrects a global product, the global record stays unchanged: the household gets a private `override` copy (one per barcode), its stock and category assignment move to the copy, and `PATCH /api/v1/products/:id` returns the copy with a new id.
- Product categories: created by the household's users (admins and members), flat (no nesting), stored per household and independent of the Open Food Facts category. A product has at most one category per household; without one it is listed directly in the stock list. Category names are unique per household (case-insensitive). Deleting a category keeps its products and stock.
- Stock list: all category folders come first, then the products without category (no "none" folder). A folder shows its product count, the worst expiry status and a total (stock quantity = number of packages × the product's amount): g/kg → kg and ml/l → l (1 l = 1 kg; the unit of the larger group of products wins, kg on a tie); a category with only `pack` products shows the pack count; products without an amount count as packs; nothing is shown if no total can be calculated. Tapping a folder opens `/stock/category/:categoryId`, the same page filtered to that category. Search on the top level also finds products inside folders.
- Assigning categories: per product in the product form (dropdown or "new category"), in bulk via the select mode of the stock list ("move to category"), and in Settings → Categories (create, rename, delete). API: `/api/v1/product-categories` (`PUT …/assignments` for bulk).
- Stock batch: one product at one household/location with a specific expiry date (MHD) and a whole-number quantity.
- Storage location: per household. No defaults: after creating a household the user must create the first location before adding stock.
- Household: shared inventory boundary and membership. A user belongs to exactly one.
- Roles: `admin` and `member`.
- Reminder preferences: per user (max 3 lead times). The last-used storage location is stored per device.

## Expiry status filters
- Expired: expiry date before today.
- Expiring soon: expires within 1 month (code constant, not per user).
- Long-lasting: everything else.

## Reminders
- Local notifications scheduled on the device, one bundled notification per day at 11:00 (e.g. "3 products expire soon").
- Max 3 lead times per user, in whole days before expiry; 0 means the expiry day itself. Default: one reminder 7 days before expiry. An empty list turns reminders off.
- Reconcile the schedule after stock, expiry, or preference changes. Reminders are planned up to 60 days ahead, so the app should be opened occasionally (no push in the MVP). The time is approximate (no exact alarms).

## Users and data retention
- Deleting a profile removes personal data; products and stock they created remain in the household (creator reference anonymized).
- Removing a member does not remove their created data.

## MVP
In scope: Google login, household with invite link and roles, barcode scan with Open Food Facts lookup and manual product creation, multiple batches per product, storage locations, shared stock state with real-time updates, local expiry reminders, DE/EN UI.
Post-MVP: own images (Google Drive), offline reads/caching, push notifications for other members' changes.
Never: shopping list, stock history/audit log.

## Product constraints
- A product may have multiple batches with different expiry dates, locations, and quantities.
- Product creation must not require an image.
- Barcode lookup is not guaranteed to find every product; manual entry is a first-class path.
- Expiry date is a calendar date, not a timestamp.
- Do not silently remove stock when a barcode matches multiple batches.

## Navigation
- Signed out: only the login page. Signed in without household: only household setup. With household: all screens.
- Bottom navigation bar: stock overview and settings. Settings lists members, profile, reminders, and storage locations.
- Errors are shown as dismissible red toasts (`ion-toast`).
