# Gluten-Free Tax Tracker

This repo now includes a working Expo mobile MVP in addition to the product docs.

## Run The App

1. Install dependencies with `npm install`
2. Start Expo with `npm run start`
3. Open on iPhone, Android, or web from the Expo prompt

The current build supports:

- importing a receipt image from the photo library,
- generating a mock parsed receipt,
- reviewing gluten-free matches,
- editing counterpart prices and sources,
- tracking approved extra spend,
- persisting local app state with AsyncStorage.

The receipt-analysis flow is mocked for now so we can validate the UX and data model before wiring up OCR and live product search.

## Production Next Steps

- Replace the mock receipt processor in [src/services/receiptProcessor.ts](/Users/shahv03/Documents/Codex/2026-04-16-i-want-to-make-an-app/src/services/receiptProcessor.ts) with OCR + LLM normalization.
- Add Supabase auth, storage, and Postgres syncing.
- Add a PDF evidence export endpoint.
- Add physician-document upload in the Settings screen.
- Add real product search and price-source attribution.

This app helps people with celiac disease capture grocery receipts, identify gluten-free purchases, estimate the extra cost compared with a non-gluten-free counterpart, and keep organized evidence for year-end tax prep.

## Product Goal

People with celiac disease often pay more for gluten-free groceries. In the U.S., some of that extra cost may qualify as a medical expense if the person itemizes deductions and keeps documentation. The app should make that documentation easy to collect, review, and export.

The app should not act like a tax preparer. It should help users:

- upload receipt screenshots or photos,
- detect likely gluten-free items,
- suggest a comparable non-gluten-free item and price,
- calculate the estimated price difference,
- store the receipt image plus extracted evidence,
- generate a year-end report for the user and their tax professional.

## Core User Story

As a person with celiac disease, I want to upload a grocery receipt and have the app tell me which gluten-free items I bought, how much extra I likely paid compared with standard alternatives, and keep the proof organized for tax season.

## MVP Scope

### Must Have

- User account
- Receipt upload from phone
- OCR receipt parsing
- Manual review screen for extracted line items
- Gluten-free item detection
- Suggested standard counterpart for each gluten-free item
- Estimated price-difference calculation
- Evidence storage:
  - original receipt image
  - merchant name
  - purchase date
  - extracted line items
  - matched counterpart
  - calculation history
- Yearly summary report export as PDF

### Nice to Have Later

- Store-specific price database
- Barcode scanning
- Auto-import from email receipts
- HSA/FSA and tax organizer integrations
- Doctor note storage
- Shared household account
- Confidence scores and human review queue

## Tax and Compliance Notes

Important: the app should present its result as an estimate plus evidence packet, not guaranteed tax advice.

Current references reviewed on April 16, 2026:

- IRS Publication 502 says special food may qualify only if it does not satisfy normal nutritional needs, treats an illness, and the need is substantiated by a physician.
- The Celiac Disease Foundation says gluten-free food may be deductible only for the excess cost above a comparable gluten-containing item, and users should keep receipts, a written diagnosis, and a prescription for a gluten-free diet.
- Medical expenses are generally deductible only to the extent they exceed 7.5% of adjusted gross income and only if the taxpayer itemizes deductions.

Product implications:

- Show a disclaimer during onboarding and export.
- Let users upload a physician letter or diagnosis note.
- Keep an audit trail of every receipt, extraction, edit, price source, and calculation.
- Make all AI-generated matches editable by the user.
- Export a report that includes assumptions and source data.

## Recommended MVP Stack

### Frontend

- React Native with Expo for iPhone-first capture flow
- Admin/reviewer web app in Next.js

### Backend

- Next.js API routes or a Node service
- PostgreSQL database
- Object storage for receipt images and generated PDFs

### AI / OCR

- OCR service for receipt text extraction
- LLM step to normalize merchant lines into product candidates
- Product-matching service to identify:
  - likely gluten-free item
  - standard gluten-containing counterpart
  - estimated comparison price
- Human review required for low-confidence matches

### Infrastructure

- Supabase or Firebase for fast MVP auth + storage
- Background job queue for OCR and report generation

## Core Screens

1. Onboarding
2. Upload receipt
3. Receipt review
4. Item comparison review
5. Savings/tax dashboard
6. Year-end export
7. Documents vault for diagnosis letter and physician note

## How The Receipt Flow Works

1. User uploads a screenshot or photo of a receipt.
2. OCR extracts merchant, date, totals, and line items.
3. The app normalizes abbreviated receipt text into probable products.
4. The app identifies items that appear gluten-free.
5. For each gluten-free item, the app suggests a standard counterpart.
6. The app calculates the extra amount paid:

`extra_cost = gluten_free_price - standard_counterpart_price`

7. The user reviews and fixes anything that looks wrong.
8. The app stores the final evidence and updates the yearly total.

## Matching Logic

For each line item, store:

- raw receipt text
- normalized product name
- brand
- gluten-free flag
- confidence
- suggested counterpart product
- counterpart price
- price source
- final approved extra cost

The app should never silently finalize low-confidence matches. The user should approve or correct them.

## Hard Parts To Get Right

- Receipt OCR is messy because item names are often abbreviated.
- The app needs a strong product catalog or search partner to find true counterparts.
- Tax eligibility depends on user circumstances, so messaging must stay careful.
- Price comparisons need source attribution because users may rely on them later.

## Best MVP Shortcut

For version 1, do not try to solve every grocery item automatically.

Start with:

- major grocery chains only,
- packaged products only,
- manual confirmation before saving,
- a small product-comparison database seeded with common gluten-free replacements:
  - bread
  - pasta
  - crackers
  - flour
  - cereal
  - cookies
  - frozen foods

## Success Metrics

- Receipt-to-reviewed-report completion rate
- Average review time per receipt
- Match accuracy after user review
- Total verified extra gluten-free spend tracked
- Export completion rate at tax time

## Next Build Steps

1. Build the database and storage layer.
2. Build receipt upload + OCR ingestion.
3. Build the manual review UI.
4. Add AI-based gluten-free item detection.
5. Add counterpart matching and source-backed price estimates.
6. Generate a PDF evidence report for the tax year.

## File Guide

- `README.md`: product brief and MVP
- `db-schema.sql`: initial PostgreSQL schema
- `mvp-architecture.md`: system design and implementation roadmap
