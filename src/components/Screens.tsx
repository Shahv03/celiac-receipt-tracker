import { Image, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ReceiptRecord, StoredDocument } from "../types";
import { palette } from "../theme";
import { formatCurrency, formatPercent } from "../utils/currency";
import { extraCost, recalculateReceiptTotals } from "../services/receiptProcessor";

export function DashboardScreen({
  receipts,
  onOpenReceipt,
  onUploadFromLibrary,
  onTakePhoto,
  isUploading,
}: {
  receipts: ReceiptRecord[];
  onOpenReceipt: (receiptId: string) => void;
  onUploadFromLibrary: () => void;
  onTakePhoto: () => void;
  isUploading: boolean;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.featureCard}>
        <Text style={styles.sectionEyebrow}>Start here</Text>
        <Text style={styles.sectionTitle}>Bring in screenshots or shoot a paper receipt.</Text>
        <Text style={styles.bodyText}>
          The scanner is now modeled as SKU-first instead of making up vague pantry items. We still require review before a receipt counts toward the yearly evidence total.
        </Text>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.primaryButton} onPress={onUploadFromLibrary}>
            <Text style={styles.primaryButtonText}>{isUploading ? "Analyzing..." : "Upload Screenshot"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryAccentButton} onPress={onTakePhoto}>
            <Text style={styles.secondaryAccentButtonText}>Take Receipt Photo</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionEyebrow}>Accuracy tips</Text>
        <Text style={styles.bodyText}>
          For the best scan, include the store name, purchase date, SKU or item numbers, product lines, and totals. Full screenshots are better than cropped images because they help us validate the store and receipt structure.
        </Text>
        <Text style={styles.checklistItem}>Include the top header with the store name and date.</Text>
        <Text style={styles.checklistItem}>Keep the item lines and SKU numbers visible.</Text>
        <Text style={styles.checklistItem}>Include the bottom totals when possible.</Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Recent receipts</Text>
        {receipts.length === 0 ? (
          <Text style={styles.bodyText}>No receipts yet. Import a screenshot or use the camera to begin your evidence trail.</Text>
        ) : (
          receipts.map((receipt) => (
            <TouchableOpacity key={receipt.id} style={styles.receiptCard} onPress={() => onOpenReceipt(receipt.id)}>
              <View style={styles.receiptCardLeft}>
                <Text style={styles.receiptMerchant}>{receipt.merchantName}</Text>
                <Text style={styles.receiptMeta}>
                  {receipt.purchaseDate} • {receipt.source === "camera" ? "Camera" : "Screenshot"} • Review v{receipt.reviewVersion}
                </Text>
              </View>
              <View style={styles.receiptStats}>
                <Text style={styles.receiptValue}>{formatCurrency(receipt.summary.approvedExtraSpendCents)}</Text>
                <Text style={styles.receiptMeta}>{receipt.summary.approvedItemCount} approved items</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );
}

export function UploadScreen({
  isUploading,
  onPickReceipt,
  onTakePhoto,
  receiptCount,
}: {
  isUploading: boolean;
  onPickReceipt: () => void;
  onTakePhoto: () => void;
  receiptCount: number;
}) {
  return (
    <View style={styles.stack}>
      <View style={[styles.featureCard, styles.uploadCard]}>
        <Text style={styles.sectionEyebrow}>Receipt capture</Text>
        <Text style={styles.sectionTitle}>Choose how you want to feed the scanner.</Text>
        <Text style={styles.bodyText}>
          Screenshots usually preserve SKU numbers best. Camera mode is here for paper receipts, with the review screen making you verify the SKU-based matches before they count.
        </Text>
        <View style={styles.evidencePanel}>
          <EvidenceLine label="Include on the receipt" value="Store name, date, SKU or item numbers, line items, and totals." />
          <EvidenceLine label="Best upload" value="A full screenshot that is not cropped or edited." />
          <EvidenceLine label="For camera photos" value="Lay the receipt flat, avoid shadows, and make sure the top and bottom are both visible." />
        </View>
        <View style={styles.actionColumn}>
          <TouchableOpacity style={styles.primaryButton} onPress={onPickReceipt}>
            <Text style={styles.primaryButtonText}>{isUploading ? "Processing screenshot..." : "Upload Screenshot"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryAccentButton} onPress={onTakePhoto}>
            <Text style={styles.secondaryAccentButtonText}>Take Receipt Photo</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.uploadMeta}>{receiptCount} receipt{receiptCount === 1 ? "" : "s"} tracked so far</Text>
      </View>
    </View>
  );
}

export function ReceiptDetailScreen({
  receipt,
  onBack,
  onChange,
  onDelete,
}: {
  receipt: ReceiptRecord;
  onBack: () => void;
  onChange: (receipt: ReceiptRecord) => void;
  onDelete: (receiptId: string) => void;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.rowBetween}>
        <TouchableOpacity style={styles.secondaryButton} onPress={onBack}>
          <Text style={styles.secondaryButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryButton, styles.deleteButton]} onPress={() => onDelete(receipt.id)}>
          <Text style={[styles.secondaryButtonText, styles.deleteButtonText]}>Delete Receipt</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionEyebrow}>Evidence review</Text>
        <Text style={styles.sectionTitle}>{receipt.merchantName}</Text>
        <Text style={styles.bodyText}>
          Review version {receipt.reviewVersion}. This pass favors SKU-linked matches and same-store gluten comparisons where possible.
        </Text>
        <View style={styles.heroSummary}>
          <View>
            <Text style={styles.summaryLabel}>Approved extra spend</Text>
            <Text style={styles.summaryValue}>{formatCurrency(receipt.summary.approvedExtraSpendCents)}</Text>
          </View>
          <View>
            <Text style={styles.summaryLabel}>Estimated total</Text>
            <Text style={styles.summaryValue}>{formatCurrency(receipt.summary.estimatedExtraSpendCents)}</Text>
          </View>
        </View>
      </View>

      {receipt.imageUri ? (
        <Image
          source={{ uri: receipt.imageUri }}
          style={[
            styles.receiptImage,
            { aspectRatio: receipt.imageWidth > 0 && receipt.imageHeight > 0 ? receipt.imageWidth / receipt.imageHeight : 1 },
          ]}
          resizeMode="contain"
        />
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.sectionEyebrow}>Scanner notes</Text>
        {receipt.processingNotes.map((note) => (
          <Text key={note} style={styles.checklistItem}>
            {note}
          </Text>
        ))}
      </View>

      <View style={styles.stack}>
        {receipt.items.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.rowBetween}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemRaw}>{item.rawLabel}</Text>
                <Text style={styles.itemName}>{item.normalizedName}</Text>
              </View>
              <Switch
                value={item.userApproved}
                onValueChange={(approved) => {
                  const updatedReceipt = recalculateReceiptTotals({
                    ...receipt,
                    items: receipt.items.map((currentItem) =>
                      currentItem.id === item.id ? { ...currentItem, userApproved: approved } : currentItem
                    ),
                  });
                  onChange(updatedReceipt);
                }}
                trackColor={{ true: palette.clay }}
              />
            </View>

            <View style={styles.itemMetaRow}>
              <Pill label={item.glutenFree ? "Gluten-free" : "Not gluten-free"} tone={item.glutenFree ? "green" : "rose"} />
              <Pill label={`Confidence ${formatPercent(item.confidence)}`} tone="neutral" />
              <Pill label={item.matchMethod.toUpperCase()} tone="neutral" />
              <Pill label={`SKU ${item.sku}`} tone="neutral" />
            </View>

            <View style={styles.evidencePanel}>
              <EvidenceLine label="Match reason" value={item.matchReason} />
              <EvidenceLine label="Price source" value={item.priceSource} />
              <EvidenceLine label="Counterpart store" value={item.counterpartStore ?? receipt.merchantName} />
            </View>

            <View style={styles.editGrid}>
              <EditableField
                label="Item price"
                value={(item.priceCents / 100).toFixed(2)}
                onChangeText={(next) => onChange(updateItem(receipt, item.id, "priceCents", dollarsToCents(next)))}
              />
              <EditableField
                label="Counterpart price"
                value={(item.counterpartPriceCents / 100).toFixed(2)}
                onChangeText={(next) => onChange(updateItem(receipt, item.id, "counterpartPriceCents", dollarsToCents(next)))}
              />
              <EditableField
                label="Counterpart"
                value={item.counterpartName}
                onChangeText={(next) => onChange(updateItem(receipt, item.id, "counterpartName", next))}
              />
              <EditableField
                label="Price source"
                value={item.priceSource}
                onChangeText={(next) => onChange(updateItem(receipt, item.id, "priceSource", next))}
              />
            </View>

            <View style={styles.itemTotals}>
              <Text style={styles.summaryLabel}>Extra paid for gluten-free version</Text>
              <Text style={styles.itemExtra}>{formatCurrency(extraCost(item))}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ReportsScreen({
  receipts,
  onOpenReceipt,
  onRestartReview,
}: {
  receipts: ReceiptRecord[];
  onOpenReceipt: (receiptId: string) => void;
  onRestartReview: (receiptId: string) => void;
}) {
  const total = receipts.reduce((sum, receipt) => sum + receipt.summary.approvedExtraSpendCents, 0);

  return (
    <View style={styles.stack}>
      <View style={styles.featureCard}>
        <Text style={styles.sectionEyebrow}>Year-end packet</Text>
        <Text style={styles.sectionTitle}>Report cards keep the receipt image attached.</Text>
        <Text style={styles.bodyText}>
          Every report row now keeps the receipt screenshot or photo visible, plus a way to reopen the evidence review or force a brand-new review pass from the same receipt.
        </Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>2026 summary</Text>
        <Text style={styles.reportTotal}>{formatCurrency(total)}</Text>
        <Text style={styles.bodyText}>{receipts.length} receipts in the evidence archive.</Text>
      </View>

      {receipts.map((receipt) => (
        <View key={receipt.id} style={styles.reportCard}>
          {receipt.imageUri ? (
            <Image
              source={{ uri: receipt.imageUri }}
              style={[
                styles.reportImage,
                { aspectRatio: receipt.imageWidth > 0 && receipt.imageHeight > 0 ? receipt.imageWidth / receipt.imageHeight : 1.6 },
              ]}
              resizeMode="contain"
            />
          ) : null}
          <View style={styles.reportBody}>
            <Text style={styles.receiptMerchant}>{receipt.merchantName}</Text>
            <Text style={styles.receiptMeta}>
              {receipt.purchaseDate} • {receipt.source === "camera" ? "Camera photo" : "Screenshot"} • Review v{receipt.reviewVersion}
            </Text>
            <Text style={styles.reportNote}>
              {receipt.status === "finalized"
                ? `${receipt.summary.approvedItemCount} approved gluten-free items.`
                : "Needs another approval pass before final evidence use."}
            </Text>
            <Text style={styles.receiptValue}>{formatCurrency(receipt.summary.approvedExtraSpendCents)}</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.primaryButton} onPress={() => onOpenReceipt(receipt.id)}>
                <Text style={styles.primaryButtonText}>Open Review</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryAccentButton} onPress={() => onRestartReview(receipt.id)}>
                <Text style={styles.secondaryAccentButtonText}>Review Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

export function SettingsScreen({ documents }: { documents: StoredDocument[] }) {
  return (
    <View style={styles.stack}>
      <View style={styles.panel}>
        <Text style={styles.sectionEyebrow}>Tax documentation</Text>
        <Text style={styles.sectionTitle}>Required records to store later</Text>
        <Text style={styles.bodyText}>
          This screen should eventually keep physician documents, diagnosis letters, and exported evidence packets together with the receipt archive.
        </Text>
      </View>

      <View style={styles.featureCard}>
        <Text style={styles.sectionTitle}>Scanner roadmap</Text>
        <Text style={styles.checklistItem}>Use OCR to capture raw lines and merchant-specific SKU tokens</Text>
        <Text style={styles.checklistItem}>Resolve products from store SKU catalogs before using AI name expansion</Text>
        <Text style={styles.checklistItem}>For Target receipts, prefer a Target gluten counterpart price first</Text>
        <Text style={styles.checklistItem}>If SKU resolution fails, keep the line in manual review instead of inventing products</Text>
        <Text style={styles.uploadMeta}>{documents.length} stored document placeholders</Text>
      </View>
    </View>
  );
}

function EditableField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={palette.muted}
      />
    </View>
  );
}

function EvidenceLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.evidenceLine}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.evidenceValue}>{value}</Text>
    </View>
  );
}

function Pill({ label, tone }: { label: string; tone: "green" | "rose" | "neutral" }) {
  return (
    <View
      style={[
        styles.pill,
        tone === "green" && styles.pillGreen,
        tone === "rose" && styles.pillRose,
        tone === "neutral" && styles.pillNeutral,
      ]}
    >
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

function updateItem<K extends keyof ReceiptRecord["items"][number]>(
  receipt: ReceiptRecord,
  itemId: string,
  key: K,
  value: ReceiptRecord["items"][number][K]
) {
  return recalculateReceiptTotals({
    ...receipt,
    items: receipt.items.map((item) => (item.id === itemId ? { ...item, [key]: value } : item)),
  });
}

function dollarsToCents(value: string) {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return 0;
  }

  return Math.max(Math.round(parsed * 100), 0);
}

const styles = StyleSheet.create({
  stack: {
    gap: 16,
  },
  featureCard: {
    backgroundColor: palette.cardElevated,
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: palette.line,
  },
  uploadCard: {
    backgroundColor: "#131715",
  },
  panel: {
    backgroundColor: palette.card,
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: palette.line,
  },
  sectionEyebrow: {
    color: "#ff9f61",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    fontSize: 12,
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 28,
    lineHeight: 32,
    marginTop: 8,
    fontFamily: "Georgia",
  },
  bodyText: {
    color: palette.muted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 18,
  },
  actionColumn: {
    gap: 12,
    marginTop: 18,
  },
  primaryButton: {
    backgroundColor: palette.clay,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  primaryButtonText: {
    color: palette.textOnAccent,
    fontWeight: "700",
    fontSize: 16,
  },
  secondaryAccentButton: {
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    backgroundColor: "#1f362c",
    borderWidth: 1,
    borderColor: "#2f5a47",
  },
  secondaryAccentButtonText: {
    color: "#c8e7d4",
    fontWeight: "700",
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: "#18231c",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: palette.line,
  },
  secondaryButtonText: {
    color: palette.ink,
    fontWeight: "700",
  },
  deleteButton: {
    backgroundColor: "#2d1712",
    borderColor: "#5d2f24",
  },
  deleteButtonText: {
    color: "#ffb7a6",
  },
  uploadMeta: {
    color: palette.muted,
    marginTop: 12,
  },
  receiptCard: {
    backgroundColor: "#16201a",
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: palette.line,
    marginTop: 12,
    gap: 12,
  },
  receiptCardLeft: {
    flex: 1,
  },
  receiptMerchant: {
    color: palette.ink,
    fontWeight: "700",
    fontSize: 16,
  },
  receiptMeta: {
    color: palette.muted,
    marginTop: 4,
  },
  receiptStats: {
    alignItems: "flex-end",
  },
  receiptValue: {
    color: "#ffb06f",
    fontWeight: "800",
    fontSize: 18,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  heroSummary: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#17231c",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  summaryLabel: {
    color: palette.muted,
    fontSize: 13,
  },
  summaryValue: {
    color: palette.ink,
    fontWeight: "700",
    fontSize: 20,
    marginTop: 4,
  },
  receiptImage: {
    width: "100%",
    borderRadius: 24,
    minHeight: 240,
    backgroundColor: "#0b0e0c",
    borderWidth: 1,
    borderColor: palette.line,
  },
  itemCard: {
    backgroundColor: "#141f19",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.line,
  },
  itemHeader: {
    flex: 1,
    paddingRight: 12,
  },
  itemRaw: {
    color: "#ff9f61",
    fontWeight: "700",
    fontSize: 12,
    letterSpacing: 0.8,
  },
  itemName: {
    color: palette.ink,
    fontSize: 20,
    lineHeight: 24,
    marginTop: 6,
    fontFamily: "Georgia",
  },
  itemMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  pillGreen: {
    backgroundColor: palette.mint,
  },
  pillRose: {
    backgroundColor: palette.rose,
  },
  pillNeutral: {
    backgroundColor: "#22342a",
  },
  pillText: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: "700",
  },
  evidencePanel: {
    marginTop: 16,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#101813",
    borderWidth: 1,
    borderColor: palette.line,
    gap: 10,
  },
  evidenceLine: {
    gap: 4,
  },
  evidenceValue: {
    color: palette.ink,
    lineHeight: 20,
  },
  editGrid: {
    gap: 12,
    marginTop: 16,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: palette.muted,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontWeight: "700",
  },
  input: {
    backgroundColor: "#0f1612",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: palette.ink,
    fontSize: 15,
  },
  itemTotals: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  itemExtra: {
    color: "#ffb06f",
    fontSize: 24,
    fontWeight: "800",
    marginTop: 4,
  },
  reportTotal: {
    color: "#ffb06f",
    fontSize: 36,
    fontWeight: "800",
    marginTop: 10,
  },
  reportCard: {
    backgroundColor: palette.card,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: palette.line,
  },
  reportImage: {
    width: "100%",
    minHeight: 220,
    backgroundColor: "#0b0e0c",
  },
  reportBody: {
    padding: 18,
    gap: 8,
  },
  reportNote: {
    color: palette.muted,
    lineHeight: 20,
  },
  checklistItem: {
    marginTop: 10,
    color: palette.ink,
    fontSize: 15,
    lineHeight: 21,
  },
});
