import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, TAB_BAR_HEIGHT } from "@/theme";
import { ScreenBackground } from "./ScreenBackground";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenBackground />
      <View style={{ flex: 1, width: "100%", maxWidth: 1000, alignSelf: "center" }}>{children}</View>
    </View>
  );
}

/** Padding for scrollable content that sits under the status bar and above the floating tab bar. */
export function useTabPadding() {
  const i = useSafeAreaInsets();
  return { paddingTop: i.top + 12, paddingBottom: TAB_BAR_HEIGHT + i.bottom + 40 };
}

export function useStackPadding() {
  const i = useSafeAreaInsets();
  return { top: i.top, bottom: i.bottom + 28 };
}
