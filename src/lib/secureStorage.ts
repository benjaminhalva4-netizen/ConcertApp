import * as SecureStore from "expo-secure-store";

/**
 * SecureStore values are limited in size on some platforms and a Supabase session
 * can exceed it, so the value is split over several keys.
 */
const CHUNK = 1800;

async function count(key: string): Promise<number> {
  const raw = await SecureStore.getItemAsync(`${key}.n`);
  const n = raw ? parseInt(raw, 10) : 0;
  return Number.isFinite(n) ? n : 0;
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const n = await count(key);
    if (n === 0) return null;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
      const part = await SecureStore.getItemAsync(`${key}.${i}`);
      if (part == null) return null;
      parts.push(part);
    }
    return parts.join("");
  },
  async setItem(key: string, value: string): Promise<void> {
    await secureStorage.removeItem(key);
    const chunks = value.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, "g")) ?? [""];
    await SecureStore.setItemAsync(`${key}.n`, String(chunks.length));
    for (let i = 0; i < chunks.length; i++) await SecureStore.setItemAsync(`${key}.${i}`, chunks[i]);
  },
  async removeItem(key: string): Promise<void> {
    const n = await count(key);
    for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(`${key}.${i}`);
    await SecureStore.deleteItemAsync(`${key}.n`);
  },
};
