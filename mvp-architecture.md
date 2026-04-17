# MVP Architecture

## Product Positioning

This product should be marketed as:

"A receipt and evidence tracker for gluten-free medical food expenses."

Avoid saying:

- guaranteed deduction
- tax refund calculator
- IRS-approved deduction amount

Safer language:

- estimated extra gluten-free spend
- evidence packet for your tax preparer
- year-end medical food expense summary

## End-To-End Flow

### 1. Capture

- User takes a receipt photo or uploads a screenshot.
- Image is stored immediately.
- Backend creates a `receipt` row with `ocr_status = pending`.

### 2. OCR

- OCR extracts raw text and line positions.
- Store raw OCR output in `receipt_processing_event`.
- Parse merchant, date, totals, and line items.

### 3. Product Normalization

- Expand abbreviated strings like `GF BRD WHT` into a probable product name.
- Detect brand names when possible.
- Flag uncertain parses for manual review.

### 4. Gluten-Free Detection

- Determine whether the item is likely marketed as gluten-free.
- Use a mix of:
  - product catalog lookup,
  - keyword heuristics,
  - AI normalization,
  - user correction.

### 5. Counterpart Matching

- Find the nearest non-gluten-free equivalent.
- Compare by product category, size, and brand when possible.
- Record source URL or catalog evidence for the comparison price.

### 6. User Review

- User sees each proposed gluten-free item.
- User can:
  - mark as correct,
  - edit the item name,
  - reject false positives,
  - replace the suggested counterpart,
  - enter a manual counterpart price.

### 7. Finalization

- Save approved comparisons.
- Calculate approved extra spend for the receipt.
- Update the yearly summary.

### 8. Export

- Generate a PDF containing:
  - user name,
  - tax year,
  - disclaimer,
  - receipt list,
  - approved gluten-free items,
  - counterpart used,
  - price source,
  - extra-cost total,
  - attached receipt references.

## Suggested Service Boundaries

### Mobile App

- authentication
- image capture
- upload progress
- review UI
- dashboard

### API Server

- auth/session
- receipt CRUD
- OCR job creation
- item comparison CRUD
- yearly report generation

### Worker

- OCR processing
- product normalization
- counterpart matching
- PDF generation

### Data Sources

- internal product catalog
- retailer product APIs where available
- curated manual database for common gluten-free substitutes

## AI Usage Guidance

Use AI where ambiguity is highest, not where deterministic logic is enough.

Good uses:

- expanding abbreviated receipt line items
- classifying whether an item is probably gluten-free
- proposing a counterpart category

Do not let AI be the only source for:

- final tax eligibility
- final deduction amount
- final approved price comparison without user review

## MVP Technical Recommendation

If starting fast with one engineer:

- Expo React Native app
- Supabase Auth
- Supabase Postgres
- Supabase Storage
- Node/TypeScript worker
- OCR provider
- LLM prompt for normalization and matching

## Initial API Sketch

### `POST /receipts`

Creates a receipt upload record and returns a signed upload target.

### `POST /receipts/:id/process`

Queues OCR + line-item extraction.

### `GET /receipts/:id`

Returns receipt metadata, line items, and comparison results.

### `PATCH /line-items/:id`

Lets the user correct normalized data or gluten-free status.

### `PATCH /comparisons/:id`

Lets the user approve or edit the counterpart.

### `GET /reports/:year`

Returns yearly totals and export status.

### `POST /reports/:year/generate`

Builds the final PDF packet.

## Example Review Rules

- If OCR confidence is low, require manual item name confirmation.
- If counterpart source is missing, do not count the item in finalized totals.
- If the user rejects an item, keep it in the audit trail but exclude it from totals.
- If the calculated difference is negative, clamp to zero.

## Biggest Risk Areas

### 1. Bad OCR

Mitigation:

- ask for one receipt per upload,
- crop and enhance images before OCR,
- show clear retry UI.

### 2. Weak Product Matching

Mitigation:

- begin with a curated list of common gluten-free categories,
- require review,
- store manual overrides to improve future suggestions.

### 3. Legal Messaging

Mitigation:

- use clear disclaimers,
- avoid promising eligibility,
- make export language accountant-friendly.

## What I Would Build First

Week 1:

- auth
- receipt upload
- database schema
- storage

Week 2:

- OCR pipeline
- receipt line-item review screen

Week 3:

- gluten-free detection
- counterpart suggestion
- extra-cost calculation

Week 4:

- yearly dashboard
- PDF evidence export
- onboarding disclaimers and document vault
