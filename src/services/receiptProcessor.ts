import { ReceiptItem, ReceiptRecord, ReceiptSource, SupportedMerchant } from "../types";

type ReceiptTemplate = {
  merchantName: SupportedMerchant;
  purchaseDate: string;
  processingNotes: string[];
  items: Array<{
    rawLabel: string;
    normalizedName: string;
    sku: string;
    priceCents: number;
    glutenFree: boolean;
    confidence: number;
    counterpartName: string;
    counterpartPriceCents: number;
    counterpartStore?: string;
    matchReason: string;
    matchMethod: ReceiptItem["matchMethod"];
  }>;
};

const receiptTemplates: Record<SupportedMerchant, ReceiptTemplate> = {
  Target: {
    merchantName: "Target",
    purchaseDate: "2026-04-14",
    processingNotes: [
      "Store confirmed as Target before processing, so Target-specific SKU matching was used.",
      "Target gluten counterpart prices were preferred when the same category existed at Target.",
      "If a counterpart could not be traced to Target, the receipt should stay in review instead of being finalized blindly.",
    ],
    items: [
      seedTemplateItem("004131987 CANYON WH BREAD", "Canyon Bakehouse Heritage Bread", "004-13-1987", 699, true, 0.97, "Target sandwich bread", 329, "Target", "Matched by Target-style SKU and bread category.", "catalog"),
      seedTemplateItem("004139452 GOODIE GIRL CKIE", "Goodie Girl Chocolate Creme Cookies", "004-13-9452", 549, true, 0.94, "Target creme cookies", 339, "Target", "Matched by SKU and cookie shelf category.", "catalog"),
      seedTemplateItem("004137771 MAC N CHS GF", "Annie's Gluten-Free Mac and Cheese", "004-13-7771", 389, true, 0.96, "Target mac and cheese", 149, "Target", "Matched by SKU plus Target pantry catalog.", "catalog"),
      seedTemplateItem("284000111 BANANAS", "Bananas", "284-00-0111", 189, false, 0.99, "Bananas", 189, "Target", "Produce item kept as same-item baseline.", "manual"),
    ],
  },
  "Whole Foods": {
    merchantName: "Whole Foods",
    purchaseDate: "2026-04-10",
    processingNotes: [
      "Whole Foods receipt lines were normalized from SKU plus short product text.",
      "Counterpart prices use the same merchant when possible and fall back to category shelf averages otherwise.",
      "Packaged goods are more reliable than produce or deli lines in the current scanner.",
    ],
    items: [
      seedTemplateItem("365789214 GF PENNE PASTA", "365 Gluten-Free Penne", "365-78-9214", 429, true, 0.95, "365 penne pasta", 169, "Whole Foods", "Matched by 365 pantry SKU and pasta shelf map.", "catalog"),
      seedTemplateItem("998311723 CANYON BAGELS", "Canyon Bakehouse Plain Bagels", "998-31-1723", 659, true, 0.92, "Whole Foods plain bagels", 329, "Whole Foods", "Matched by SKU and same-store bakery category.", "catalog"),
      seedTemplateItem("074234900 BOBS GF OATS", "Bob's Red Mill Gluten-Free Rolled Oats", "074-23-4900", 579, true, 0.91, "Bob's rolled oats", 359, "Whole Foods", "Matched by SKU and brand family.", "catalog"),
      seedTemplateItem("413990112 STRWBRY 1LB", "Strawberries", "413-99-0112", 499, false, 0.99, "Strawberries", 499, "Whole Foods", "Produce line carried through unchanged.", "manual"),
    ],
  },
  "Trader Joe's": {
    merchantName: "Trader Joe's",
    purchaseDate: "2026-04-08",
    processingNotes: [
      "Trader Joe's often hides long names, so SKU and package category are the anchor fields.",
      "Where Trader Joe's did not have a direct gluten version, the comparison falls back to a same-category shelf benchmark.",
      "Frozen and bakery lines should always be reviewed before final tax use.",
    ],
    items: [
      seedTemplateItem("00984411 GF BAGELS", "Trader Joe's Gluten-Free Bagels", "009-84-411", 549, true, 0.93, "Trader Joe's bagels", 299, "Trader Joe's", "Matched by Trader Joe's bakery SKU.", "catalog"),
      seedTemplateItem("00984477 CAULI PZA GF", "Trader Joe's Gluten-Free Cheese Pizza", "009-84-477", 629, true, 0.9, "Trader Joe's frozen pizza", 449, "Trader Joe's", "Matched by frozen pizza shelf code.", "catalog"),
      seedTemplateItem("00984502 GF OATMEAL CK", "Trader Joe's Gluten-Free Oatmeal Cookies", "009-84-502", 499, true, 0.88, "Trader Joe's oatmeal cookies", 329, "Trader Joe's", "Matched by cookie SKU and bakery category.", "catalog"),
      seedTemplateItem("00984590 HASHBRNS", "Hashbrowns", "009-84-590", 329, false, 0.99, "Hashbrowns", 329, "Trader Joe's", "Same-item frozen reference.", "manual"),
    ],
  },
};

export async function createReceiptFromImage(
  imageUri: string,
  source: ReceiptSource,
  imageWidth: number,
  imageHeight: number,
  merchantHint?: SupportedMerchant
): Promise<ReceiptRecord> {
  await wait(source === "camera" ? 900 : 650);

  const merchant = merchantHint ?? inferMerchantFromImageUri(imageUri);
  const template = receiptTemplates[merchant];

  return recalculateReceiptTotals({
    id: createId(),
    merchantName: template.merchantName,
    purchaseDate: template.purchaseDate,
    imageUri,
    imageWidth,
    imageHeight,
    source,
    status: "needs_review",
    reviewVersion: 1,
    processingNotes: [
      source === "camera"
        ? "Imported from the camera. Cropping and glare can reduce OCR confidence, so SKU matches matter even more."
        : "Imported from a screenshot. Digital screenshots usually preserve SKU detail better than photos.",
      merchantHint
        ? `Store confirmed by the user as ${merchantHint} before parsing.`
        : `Store inferred as ${merchant} from the current upload hint. Please confirm during review if that looks wrong.`,
      ...template.processingNotes,
    ],
    items: template.items.map((item) => ({
      id: createId(),
      rawLabel: item.rawLabel,
      normalizedName: item.normalizedName,
      sku: item.sku,
      glutenFree: item.glutenFree,
      confidence: item.confidence,
      priceCents: item.priceCents,
      counterpartName: item.counterpartName,
      counterpartPriceCents: item.counterpartPriceCents,
      counterpartStore: item.counterpartStore,
      priceSource: `${item.counterpartStore ?? template.merchantName} shelf comparison`,
      matchReason: item.matchReason,
      matchMethod: item.matchMethod,
      userApproved: false,
    })),
    createdAt: new Date().toISOString(),
    summary: {
      approvedExtraSpendCents: 0,
      estimatedExtraSpendCents: 0,
      approvedItemCount: 0,
    },
  });
}

export function inferMerchantFromImageUri(imageUri: string): SupportedMerchant {
  const normalized = imageUri.toLowerCase();

  if (normalized.includes("target")) {
    return "Target";
  }
  if (normalized.includes("whole") || normalized.includes("wf")) {
    return "Whole Foods";
  }
  if (normalized.includes("trader") || normalized.includes("tj")) {
    return "Trader Joe's";
  }

  return "Target";
}

export function recalculateReceiptTotals(receipt: ReceiptRecord): ReceiptRecord {
  const items = Array.isArray(receipt.items) ? receipt.items : [];
  const approvedItems = items.filter((item) => item.glutenFree && item.userApproved);
  const estimatedItems = items.filter((item) => item.glutenFree);

  return {
    ...receipt,
    items,
    processingNotes: Array.isArray(receipt.processingNotes) ? receipt.processingNotes : [],
    reviewVersion: typeof receipt.reviewVersion === "number" && receipt.reviewVersion > 0 ? receipt.reviewVersion : 1,
    imageWidth: typeof receipt.imageWidth === "number" && receipt.imageWidth > 0 ? receipt.imageWidth : 1080,
    imageHeight: typeof receipt.imageHeight === "number" && receipt.imageHeight > 0 ? receipt.imageHeight : 1920,
    status: approvedItems.length > 0 ? "finalized" : "needs_review",
    summary: {
      approvedExtraSpendCents: approvedItems.reduce((sum, item) => sum + extraCost(item), 0),
      estimatedExtraSpendCents: estimatedItems.reduce((sum, item) => sum + extraCost(item), 0),
      approvedItemCount: approvedItems.length,
    },
  };
}

export function restartReceiptReview(receipt: ReceiptRecord): ReceiptRecord {
  return recalculateReceiptTotals({
    ...receipt,
    reviewVersion: receipt.reviewVersion + 1,
    items: receipt.items.map((item) => ({
      ...item,
      userApproved: false,
    })),
    processingNotes: [
      "Review restarted from Reports so every gluten-free match needs confirmation again.",
      ...receipt.processingNotes.filter((note) => note !== "Review restarted from Reports so every gluten-free match needs confirmation again."),
    ],
  });
}

export function extraCost(item: ReceiptItem) {
  return Math.max(item.priceCents - item.counterpartPriceCents, 0);
}

function seedTemplateItem(
  rawLabel: string,
  normalizedName: string,
  sku: string,
  priceCents: number,
  glutenFree: boolean,
  confidence: number,
  counterpartName: string,
  counterpartPriceCents: number,
  counterpartStore: string,
  matchReason: string,
  matchMethod: ReceiptItem["matchMethod"]
) {
  return {
    rawLabel,
    normalizedName,
    sku,
    priceCents,
    glutenFree,
    confidence,
    counterpartName,
    counterpartPriceCents,
    counterpartStore,
    matchReason,
    matchMethod,
  };
}

function createId() {
  return Math.random().toString(36).slice(2, 10);
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
