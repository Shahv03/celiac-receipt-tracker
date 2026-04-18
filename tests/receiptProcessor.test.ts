import test from "node:test";
import assert from "node:assert/strict";
import { createReceiptFromImage, inferMerchantFromImageUri } from "../src/services/receiptProcessor";

test("inferMerchantFromImageUri defaults to Target when no hint is present", () => {
  assert.equal(inferMerchantFromImageUri("file:///var/mobile/screenshot.png"), "Target");
});

test("inferMerchantFromImageUri recognizes Target hints", () => {
  assert.equal(inferMerchantFromImageUri("file:///tmp/target-receipt.png"), "Target");
});

test("createReceiptFromImage honors merchant confirmation", async () => {
  const receipt = await createReceiptFromImage("file:///tmp/random.png", "library", 1179, 2556, "Target");

  assert.equal(receipt.merchantName, "Target");
  assert.equal(receipt.imageWidth, 1179);
  assert.equal(receipt.imageHeight, 2556);
  assert.match(receipt.processingNotes[1], /Store confirmed by the user as Target/);
});
