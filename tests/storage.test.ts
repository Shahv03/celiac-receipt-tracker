import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAppState } from "../src/services/storage";
import { AppState } from "../src/types";

test("normalizeAppState migrates old receipts without items into safe defaults", () => {
  const state = normalizeAppState({
    receipts: [
      {
        id: "old-1",
        merchantName: "Legacy Store",
        purchaseDate: "2026-03-19",
        imageUri: "legacy.png",
      },
    ],
  } as unknown as Partial<AppState>);

  assert.equal(state.receipts.length, 1);
  assert.deepEqual(state.receipts[0].items, []);
  assert.equal(state.receipts[0].reviewVersion, 1);
  assert.equal(state.receipts[0].processingNotes.length, 1);
  assert.equal(state.receipts[0].summary.approvedItemCount, 0);
});

test("normalizeAppState preserves existing item arrays", () => {
  const state = normalizeAppState({
    receipts: [
      {
        id: "receipt-2",
        merchantName: "Target",
        purchaseDate: "2026-03-19",
        imageUri: "target.png",
        items: [
          {
            id: "item-1",
            rawLabel: "004131987 CANYON WH BREAD",
            normalizedName: "Canyon Bakehouse Heritage Bread",
            sku: "004-13-1987",
            glutenFree: true,
            confidence: 0.91,
            priceCents: 699,
            counterpartName: "Target sandwich bread",
            counterpartPriceCents: 329,
            priceSource: "Target shelf comparison",
            matchReason: "Matched by SKU",
            matchMethod: "catalog",
            userApproved: true,
          },
        ],
      },
    ],
  } as unknown as Partial<AppState>);

  assert.equal(state.receipts[0].items.length, 1);
  assert.equal(state.receipts[0].summary.approvedItemCount, 1);
});
