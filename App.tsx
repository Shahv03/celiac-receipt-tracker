import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import {
  DashboardScreen,
  ReceiptDetailScreen,
  ReportsScreen,
  SettingsScreen,
} from "./src/components/Screens";
import {
  createReceiptFromImage,
  recalculateReceiptTotals,
  restartReceiptReview,
} from "./src/services/receiptProcessor";
import { loadAppState, saveAppState } from "./src/services/storage";
import { AppState, ReceiptRecord, ReceiptSource, ScreenName, SupportedMerchant } from "./src/types";
import { palette } from "./src/theme";
import { formatCurrency } from "./src/utils/currency";

const initialState: AppState = {
  receipts: [],
  documents: [],
};

export default function App() {
  const [state, setState] = useState<AppState>(initialState);
  const [activeScreen, setActiveScreen] = useState<ScreenName>("dashboard");
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    async function hydrate() {
      const stored = await loadAppState();
      if (stored) {
        setState(stored);
      }
      setIsHydrated(true);
    }

    void hydrate();
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    void saveAppState(state);
  }, [isHydrated, state]);

  const selectedReceipt = useMemo(
    () => state.receipts.find((receipt) => receipt.id === selectedReceiptId) ?? null,
    [selectedReceiptId, state.receipts]
  );

  const yearlySummary = useMemo(() => {
    return state.receipts.reduce(
      (summary, receipt) => {
        summary.totalReceipts += 1;
        summary.totalExtraSpendCents += receipt.summary.approvedExtraSpendCents;
        summary.totalApprovedItems += receipt.items.filter((item) => item.userApproved && item.glutenFree).length;
        return summary;
      },
      { totalReceipts: 0, totalExtraSpendCents: 0, totalApprovedItems: 0 }
    );
  }, [state.receipts]);

  const navigateToReceipt = (receiptId: string) => {
    setSelectedReceiptId(receiptId);
    setActiveScreen("receipt");
    setIsMenuOpen(false);
  };

  const handleImportReceipt = async (source: ReceiptSource) => {
    const permission =
      source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        source === "camera" ? "Camera access needed" : "Photo access needed",
        source === "camera"
          ? "Please allow camera access so the app can photograph paper receipts."
          : "Please allow photo library access so the app can import receipt screenshots."
      );
      return;
    }

    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({
            allowsEditing: false,
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.9,
          })
        : await ImagePicker.launchImageLibraryAsync({
            allowsEditing: false,
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.9,
          });

    if (result.canceled || result.assets.length === 0) {
      return;
    }

    setIsUploading(true);
    try {
      const asset = result.assets[0];
      const merchantHint = await confirmMerchantForImport();
      const createdReceipt = await createReceiptFromImage(
        asset.uri,
        source,
        asset.width ?? 1080,
        asset.height ?? 1920,
        merchantHint
      );
      setState((currentState) => ({
        ...currentState,
        receipts: [createdReceipt, ...currentState.receipts],
      }));
      navigateToReceipt(createdReceipt.id);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateReceipt = (updatedReceipt: ReceiptRecord) => {
    const recalculated = recalculateReceiptTotals(updatedReceipt);
    setState((currentState) => ({
      ...currentState,
      receipts: currentState.receipts.map((receipt) =>
        receipt.id === recalculated.id ? recalculated : receipt
      ),
    }));
  };

  const handleDeleteReceipt = (receiptId: string) => {
    setState((currentState) => ({
      ...currentState,
      receipts: currentState.receipts.filter((receipt) => receipt.id !== receiptId),
    }));
    setActiveScreen("dashboard");
    setSelectedReceiptId(null);
  };

  const handleRestartReceiptReview = (receiptId: string) => {
    let nextReceiptId: string | null = null;

    setState((currentState) => ({
      ...currentState,
      receipts: currentState.receipts.map((receipt) => {
        if (receipt.id !== receiptId) {
          return receipt;
        }

        const restarted = restartReceiptReview(receipt);
        nextReceiptId = restarted.id;
        return restarted;
      }),
    }));

    if (nextReceiptId) {
      navigateToReceipt(nextReceiptId);
    }
  };

  const topBannerValue = formatCurrency(yearlySummary.totalExtraSpendCents);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#0f1112", palette.canvas, "#171a1c"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.background}
      >
        <View style={styles.shell}>
          <View style={styles.header}>
            <View style={styles.topBar}>
              <View style={styles.headerCopy}>
                <Text style={styles.eyebrow}>Gluten-Free Evidence Tracker</Text>
                <Text style={styles.title}>Track the extra cost of eating safely.</Text>
                <Text style={styles.subtitle}>
                  Upload receipts, review gluten-free matches, and keep the evidence organized for tax season.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.menuButton}
                onPress={() => setIsMenuOpen((current) => !current)}
              >
                <View style={styles.menuLine} />
                <View style={styles.menuLine} />
                <View style={styles.menuLine} />
              </TouchableOpacity>
            </View>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Approved Extra Spend</Text>
              <Text style={styles.heroValue}>{topBannerValue}</Text>
              <Text style={styles.heroMeta}>
                {yearlySummary.totalApprovedItems} approved items across {yearlySummary.totalReceipts} receipts
              </Text>
            </View>
          </View>

          {isMenuOpen && (
            <View style={styles.menuPanel}>
              <MenuButton
                label="Dashboard"
                active={activeScreen === "dashboard"}
                onPress={() => {
                  setActiveScreen("dashboard");
                  setIsMenuOpen(false);
                }}
              />
              <MenuButton
                label="Reports"
                active={activeScreen === "reports"}
                onPress={() => {
                  setActiveScreen("reports");
                  setIsMenuOpen(false);
                }}
              />
              <MenuButton
                label="Settings"
                active={activeScreen === "settings"}
                onPress={() => {
                  setActiveScreen("settings");
                  setIsMenuOpen(false);
                }}
              />
            </View>
          )}

          <ScrollView contentContainerStyle={styles.content}>
            {activeScreen === "dashboard" && (
              <DashboardScreen
                receipts={state.receipts}
                onOpenReceipt={navigateToReceipt}
                onUploadFromLibrary={() => void handleImportReceipt("library")}
                onTakePhoto={() => void handleImportReceipt("camera")}
                isUploading={isUploading}
              />
            )}
            {activeScreen === "receipt" && selectedReceipt && (
              <ReceiptDetailScreen
                receipt={selectedReceipt}
                onBack={() => setActiveScreen("dashboard")}
                onChange={handleUpdateReceipt}
                onDelete={handleDeleteReceipt}
              />
            )}
            {activeScreen === "reports" && (
              <ReportsScreen
                receipts={state.receipts}
                onOpenReceipt={navigateToReceipt}
                onRestartReview={handleRestartReceiptReview}
              />
            )}
            {activeScreen === "settings" && <SettingsScreen documents={state.documents} />}
            {activeScreen === "receipt" && !selectedReceipt && (
              <View style={styles.emptyPanel}>
                <Text style={styles.emptyTitle}>Receipt not found</Text>
                <Text style={styles.emptyText}>Pick another receipt from the dashboard to keep reviewing your evidence.</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

function MenuButton({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.menuItem, active && styles.menuItemActive]}>
      <Text style={[styles.menuItemText, active && styles.menuItemTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function confirmMerchantForImport(): Promise<SupportedMerchant | undefined> {
  return new Promise((resolve) => {
    Alert.alert("Which store is this receipt from?", "Choosing the store helps us match SKU numbers and compare the gluten counterpart at the same retailer.", [
      { text: "Target", onPress: () => resolve("Target") },
      { text: "Whole Foods", onPress: () => resolve("Whole Foods") },
      { text: "Trader Joe's", onPress: () => resolve("Trader Joe's") },
      { text: "Not sure", style: "cancel", onPress: () => resolve(undefined) },
    ]);
  });
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0d0f10",
  },
  background: {
    flex: 1,
  },
  shell: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  header: {
    gap: 18,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
  },
  headerCopy: {
    gap: 8,
    flex: 1,
  },
  menuButton: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: palette.cardElevated,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  menuLine: {
    width: 20,
    height: 2,
    borderRadius: 999,
    backgroundColor: "#ffb06f",
  },
  eyebrow: {
    color: "#9dcf8f",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    color: palette.ink,
    fontSize: 34,
    lineHeight: 40,
    fontFamily: "Georgia",
  },
  subtitle: {
    color: palette.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  heroCard: {
    backgroundColor: palette.cardElevated,
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: "#254737",
    shadowColor: palette.shadow,
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 18,
  },
  heroLabel: {
    color: "#8fd0a4",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "700",
  },
  heroValue: {
    color: "#fff3e8",
    fontSize: 34,
    fontWeight: "700",
    marginTop: 8,
  },
  heroMeta: {
    color: "#bbcbbe",
    marginTop: 6,
    fontSize: 14,
  },
  menuPanel: {
    position: "absolute",
    top: 66,
    right: 0,
    zIndex: 20,
    backgroundColor: palette.cardElevated,
    borderRadius: 24,
    padding: 10,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 8,
    minWidth: 180,
    shadowColor: palette.shadow,
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 14 },
    shadowRadius: 18,
  },
  menuItem: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#121714",
  },
  menuItemActive: {
    backgroundColor: palette.clay,
  },
  menuItemText: {
    color: palette.ink,
    fontWeight: "600",
  },
  menuItemTextActive: {
    color: "#fffaf1",
  },
  content: {
    paddingVertical: 18,
    gap: 18,
  },
  emptyPanel: {
    backgroundColor: palette.card,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: palette.line,
  },
  emptyTitle: {
    fontSize: 22,
    color: palette.ink,
    fontFamily: "Georgia",
  },
  emptyText: {
    marginTop: 8,
    color: palette.muted,
    lineHeight: 20,
  },
});
