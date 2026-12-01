import AsyncStorage from "@react-native-async-storage/async-storage";

export async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function setJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("storage write failed", key, e);
  }
}

export const removeKey = (key: string) => AsyncStorage.removeItem(key).catch(() => undefined);

export const KEYS = {
  prefs: "prefs:v1",
  favorites: "favorites:v1",
  recentSearches: "recent-searches:v1",
  pushToken: "push-token:v1",
};
