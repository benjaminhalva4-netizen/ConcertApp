export const ENV = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
};

export const isSupabaseConfigured =
  ENV.supabaseUrl.startsWith("http") && !ENV.supabaseUrl.includes("YOUR-PROJECT") && ENV.supabaseAnonKey.length > 20;
