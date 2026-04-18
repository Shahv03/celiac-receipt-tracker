export type ScreenName = "dashboard" | "upload" | "receipt" | "reports" | "settings";

export type MatchMethod = "ai" | "catalog" | "manual";
export type ReceiptSource = "library" | "camera";
export type SupportedMerchant = "Target" | "Whole Foods" | "Trader Joe's";

export type ReceiptItem = {
  id: string;
  rawLabel: string;
  normalizedName: string;
  sku: string;
  brand?: string;
  glutenFree: boolean;
  confidence: number;
  priceCents: number;
  counterpartName: string;
  counterpartPriceCents: number;
  priceSource: string;
  counterpartStore?: string;
  matchReason: string;
  matchMethod: MatchMethod;
  userApproved: boolean;
  notes?: string;
};

export type ReceiptSummary = {
  approvedExtraSpendCents: number;
  estimatedExtraSpendCents: number;
  approvedItemCount: number;
};

export type ReceiptRecord = {
  id: string;
  merchantName: string;
  purchaseDate: string;
  imageUri: string;
  imageWidth: number;
  imageHeight: number;
  source: ReceiptSource;
  status: "needs_review" | "finalized";
  items: ReceiptItem[];
  summary: ReceiptSummary;
  reviewVersion: number;
  processingNotes: string[];
  createdAt: string;
};

export type StoredDocument = {
  id: string;
  type: "diagnosis_letter" | "physician_note";
  title: string;
  uploadedAt: string;
};

export type AppState = {
  receipts: ReceiptRecord[];
  documents: StoredDocument[];
};
