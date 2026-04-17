import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "../types";

const STORAGE_KEY = "gf-tax-tracker-app-state";

export async function loadAppState() {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  return JSON.parse(raw) as AppState;
}

export async function saveAppState(state: AppState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
