# Product brief

## Purpose
A shared household pantry/freezer inventory for tracking food and receiving configurable expiry reminders.

## Core user flows
1. A signed-in user scans a product barcode.
2. The backend looks up the barcode in Open Food Facts.
3. If found, show the product details for confirmation. If not found, allow manual product creation without an image.
4. Add a stock batch with an expiry date, storage location, and quantity (default: 1).
5. Storage location is mandatory. Remember the last-used location and preselect it next time.
6. To consume/remove stock, scan the barcode and choose the correct batch by expiry date (and location if needed); decrement quantity or remove the batch.
7. Household members see shared stock changes.
8. Household administrators can invite/add and remove members.
9. Each user can configure multiple expiry reminder lead times (e.g. 30 days and 14 days).

## Domain concepts
- Product: catalogue identity, usually identified by barcode; name/brand and optional image metadata.
- Stock batch: one product at one household/location with a specific expiry date and quantity.
- Storage location: household-defined or standard location selected from a dropdown.
- Household: shared inventory boundary and membership.
- Reminder preferences: per-user/device configuration.

## Product constraints
- A product may have multiple batches with different expiry dates, locations, and quantities.
- Product creation must not require an image.
- Barcode lookup is not guaranteed to find every product; manual entry is a first-class path.
- Expiry date is a calendar date, not a timestamp.
- Do not silently remove stock when a barcode matches multiple batches.
