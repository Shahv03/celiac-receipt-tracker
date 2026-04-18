import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, ReceiptItem, ReceiptRecord } from "../types";
import { recalculateReceiptTotals } from "./receiptProcessor";

const STORAGE_KEY = "gf-tax-tracker-app-state";

export async function loadAppState() {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  return normalizeAppState(JSON.parse(raw) as Partial<AppState>);
}

export async function saveAppState(state: AppState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function normalizeAppState(raw: Partial<AppState>): AppState {
  return {
    receipts: Array.isArray(raw.receipts) ? raw.receipts.map(normalizeReceiptRecord) : [],
    documents: Array.isArray(raw.documents) ? raw.documents : [],
  };
}

function normalizeReceiptRecord(raw: Partial<ReceiptRecord>): ReceiptRecord {
  const items = Array.isArray(raw.items) ? raw.items.map(normalizeReceiptItem) : [];

  return recalculateReceiptTotals({
    id: typeof raw.id === "string" ? raw.id : createFallbackId(),
    merchantName: typeof raw.merchantName === "string" ? raw.merchantName : "Unknown store",
    purchaseDate: typeof raw.purchaseDate === "string" ? raw.purchaseDate : new Date().toISOString().slice(0, 10),
    imageUri: typeof raw.imageUri === "string" ? raw.imageUri : "",
    imageWidth: typeof raw.imageWidth === "number" && raw.imageWidth > 0 ? raw.imageWidth : 1080,
    imageHeight: typeof raw.imageHeight === "number" && raw.imageHeight > 0 ? raw.imageHeight : 1920,
    source: raw.source === "camera" ? "camera" : "library",
    status: raw.status === "finalized" ? "finalized" : "needs_review",
    items,
    summary: {
      approvedExtraSpendCents: typeof raw.summary?.approvedExtraSpendCents === "number" ? raw.summary.approvedExtraSpendCents : 0,
      estimatedExtraSpendCents: typeof raw.summary?.estimatedExtraSpendCents === "number" ? raw.summary.estimatedExtraSpendCents : 0,
      approvedItemCount: typeof raw.summary?.approvedItemCount === "number" ? raw.summary.approvedItemCount : 0,
    },
    reviewVersion: typeof raw.reviewVersion === "number" && raw.reviewVersion > 0 ? raw.reviewVersion : 1,
    processingNotes: Array.isArray(raw.processingNotes)
      ? raw.processingNotes.filter((note): note is string => typeof note === "string")
      : ["Imported from an older app version. Please review this receipt again before using it as evidence."],
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
  });
}

function normalizeReceiptItem(raw: Partial<ReceiptItem>): ReceiptItem {
  return {
    id: typeof raw.id === "string" ? raw.id : createFallbackId(),
    rawLabel: typeof raw.rawLabel === "string" ? raw.rawLabel : "Unknown line item",
    normalizedName: typeof raw.normalizedName === "string" ? raw.normalizedName : "Unknown product",
    sku: typeof raw.sku === "string" ? raw.sku : "manual-review",
    brand: typeof raw.brand === "string" ? raw.brand : undefined,
    glutenFree: Boolean(raw.glutenFree),
    confidence: typeof raw.confidence === "number" ? raw.confidence : 0.5,
    priceCents: typeof raw.priceCents === "number" ? raw.priceCents : 0,
    counterpartName: typeof raw.counterpartName === "string" ? raw.counterpartName : "Manual comparison needed",
    counterpartPriceCents: typeof raw.counterpartPriceCents === "number" ? raw.counterpartPriceCents : 0,
    priceSource: typeof raw.priceSource === "string" ? raw.priceSource : "Needs review",
    counterpartStore: typeof raw.counterpartStore === "string" ? raw.counterpartStore : undefined,
    matchReason: typeof raw.matchReason === "string" ? raw.matchReason : "Imported from an older receipt format without scanner notes.",
    matchMethod:
      raw.matchMethod === "catalog" || raw.matchMethod === "manual" || raw.matchMethod === "ai"
        ? raw.matchMethod
        : "manual",
    userApproved: Boolean(raw.userApproved),
    notes: typeof raw.notes === "string" ? raw.notes : undefined,
  };
}

function createFallbackId() {
  return Math.random().toString(36).slice(2, 10);
}
