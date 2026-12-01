import "react-native-url-polyfill/auto";
import { AppState } from "react-native";
import { createClient } from "@supabase/supabase-js";
import { ENV, isSupabaseConfigured } from "./env";
import { secureStorage } from "./secureStorage";

// When credentials are missing we still create a client (so imports never crash),
// but the UI shows a setup screen and no request is ever sent to the placeholder URL.
export const supabase = createClient(
  isSupabaseConfigured ? ENV.supabaseUrl : "https://placeholder.invalid",
  isSupabaseConfigured ? ENV.supabaseAnonKey : "placeholder-key-placeholder-key",
  {
    auth: {
      storage: secureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

if (isSupabaseConfigured) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
