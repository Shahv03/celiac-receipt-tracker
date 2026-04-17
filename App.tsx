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
  UploadScreen,
} from "./src/components/Screens";
import {
  createReceiptFromImage,
  recalculateReceiptTotals,
  restartReceiptReview,
} from "./src/services/receiptProcessor";
import { loadAppState, saveAppState } from "./src/services/storage";
import { AppState, ReceiptRecord, ReceiptSource, ScreenName } from "./src/types";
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
            allowsEditing: true,
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.9,
          })
        : await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.9,
          });

    if (result.canceled || result.assets.length === 0) {
      return;
    }

    setIsUploading(true);
    try {
      const createdReceipt = await createReceiptFromImage(result.assets[0].uri, source);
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
        colors={["#08100c", palette.canvas, palette.forest]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.background}
      >
        <View style={styles.shell}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>Gluten-Free Evidence Tracker</Text>
              <Text style={styles.title}>Track the extra cost of eating safely.</Text>
              <Text style={styles.subtitle}>
                Upload receipts, review gluten-free matches, and keep the evidence organized for tax season.
              </Text>
            </View>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Approved Extra Spend</Text>
              <Text style={styles.heroValue}>{topBannerValue}</Text>
              <Text style={styles.heroMeta}>
                {yearlySummary.totalApprovedItems} approved items across {yearlySummary.totalReceipts} receipts
              </Text>
            </View>
          </View>

          <View style={styles.tabRow}>
            <TabButton label="Dashboard" active={activeScreen === "dashboard"} onPress={() => setActiveScreen("dashboard")} />
            <TabButton label="Upload" active={activeScreen === "upload"} onPress={() => setActiveScreen("upload")} />
            <TabButton label="Reports" active={activeScreen === "reports"} onPress={() => setActiveScreen("reports")} />
            <TabButton label="Settings" active={activeScreen === "settings"} onPress={() => setActiveScreen("settings")} />
          </View>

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
            {activeScreen === "upload" && (
              <UploadScreen
                isUploading={isUploading}
                onPickReceipt={() => void handleImportReceipt("library")}
                onTakePhoto={() => void handleImportReceipt("camera")}
                receiptCount={state.receipts.length}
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

function TabButton({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.tabButton, active && styles.tabButtonActive]}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#08100c",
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
  headerCopy: {
    gap: 8,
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
  tabRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 22,
  },
  tabButton: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#17241d",
    borderWidth: 1,
    borderColor: "#22362b",
  },
  tabButtonActive: {
    backgroundColor: palette.clay,
  },
  tabText: {
    color: palette.ink,
    fontWeight: "600",
  },
  tabTextActive: {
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
