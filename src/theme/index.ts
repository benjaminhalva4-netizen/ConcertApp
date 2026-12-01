import type { ThemeId } from "@/types";

export const colors = {
  bg: "#06050B",
  bgRaised: "#0D0B16",
  glass: "rgba(255,255,255,0.06)",
  glassStrong: "rgba(255,255,255,0.10)",
  border: "rgba(255,255,255,0.14)",
  borderSoft: "rgba(255,255,255,0.08)",
  text: "#F5F4FB",
  textDim: "rgba(245,244,251,0.66)",
  textFaint: "rgba(245,244,251,0.42)",
  danger: "#FB7185",
  success: "#34D399",
  warning: "#FBBF24",
};

export interface Accent {
  name: string;
  a: string; // primary glow
  b: string; // secondary
  c: string; // highlight
}

export const ACCENTS: Record<ThemeId, Accent> = {
  aurora: { name: "Aurora", a: "#8B5CF6", b: "#3B82F6", c: "#22D3EE" },
  ocean: { name: "Ocean", a: "#0EA5E9", b: "#22D3EE", c: "#818CF8" },
  sunset: { name: "Sunset", a: "#F472B6", b: "#8B5CF6", c: "#FB923C" },
};

export const radius = { sm: 12, md: 18, lg: 26, xl: 34, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

/** Sora for display, Inter for reading text. Loaded in app/_layout.tsx. */
export const fonts = {
  display: "Sora_700Bold",
  displaySemi: "Sora_600SemiBold",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemi: "Inter_600SemiBold",
};

export const TAB_BAR_HEIGHT = 72;
