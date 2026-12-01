import { Platform } from "react-native";
import * as Device from "expo-device";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import type { ConcertEvent } from "@/types";
import { reminderDate } from "./dates";
import { supabase } from "./supabase";
import { KEYS, getJSON, setJSON } from "./storage";

const isWeb = Platform.OS === "web";

if (!isWeb) Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export type Permission = "granted" | "denied" | "undetermined";

export async function getPermission(): Promise<Permission> {
  if (isWeb) return "denied";
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? "granted" : p.canAskAgain ? "undetermined" : "denied";
}

/** Only call this from an explicit user action (a settings toggle). */
export async function requestPermission(): Promise<Permission> {
  if (isWeb) return "denied";
  await ensureChannel();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? "granted" : p.canAskAgain ? "undetermined" : "denied";
}

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: "Concerts",
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: "#8B5CF6",
  });
}

export type PushResult = { ok: true; token: string } | { ok: false; reason: "not_device" | "no_project_id" | "error" };

/** Registers this device for remote pushes (signed-in users only: tokens are stored per user). */
export async function registerForPush(userId: string): Promise<PushResult> {
  if (isWeb || !Device.isDevice) return { ok: false, reason: "not_device" };
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId || projectId.startsWith("REPLACE")) return { ok: false, reason: "no_project_id" };
  try {
    await ensureChannel();
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase
      .from("notification_subscriptions")
      .upsert({ user_id: userId, expo_push_token: token, platform: Platform.OS }, { onConflict: "user_id,expo_push_token" });
    if (error) throw error;
    await setJSON(KEYS.pushToken, token);
    return { ok: true, token };
  } catch (e) {
    console.warn("push registration failed", e);
    return { ok: false, reason: "error" };
  }
}

export async function unregisterPush(userId: string) {
  const token = await getJSON<string | null>(KEYS.pushToken, null);
  if (!token) return;
  await supabase.from("notification_subscriptions").delete().eq("user_id", userId).eq("expo_push_token", token);
  await setJSON(KEYS.pushToken, null);
}

const REMINDER_PREFIX = "reminder:";

/**
 * Makes the set of scheduled local reminders match the favourite concerts:
 * one reminder the evening before each upcoming show. Idempotent. Never prompts for permission.
 */
export async function syncReminders(
  events: ConcertEvent[],
  enabled: boolean,
  text: (e: ConcertEvent) => { title: string; body: string },
) {
  if ((await getPermission()) !== "granted") return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const existing = new Set(scheduled.filter((n) => n.identifier.startsWith(REMINDER_PREFIX)).map((n) => n.identifier));
  const wanted = new Map<string, { date: Date; event: ConcertEvent }>();
  if (enabled) {
    for (const e of events) {
      if (e.dateTbd || e.status === "cancelled") continue;
      const date = reminderDate(e.localDate, e.localTime);
      if (date) wanted.set(REMINDER_PREFIX + e.id, { date, event: e });
    }
  }
  for (const id of existing) if (!wanted.has(id)) await Notifications.cancelScheduledNotificationAsync(id);
  for (const [id, { date, event }] of wanted) {
    if (existing.has(id)) continue;
    const { title, body } = text(event);
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, data: { eventId: event.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: "default" },
    });
  }
}
