import type { ConfigContext, ExpoConfig } from "expo/config";
import { BRAND } from "./src/constants/brand";

// Run `eas init`, then put the printed project id in EAS_PROJECT_ID (env) or replace it here.
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID ?? "REPLACE_WITH_EAS_PROJECT_ID";
const BG = "#07060D";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: BRAND.name,
  slug: BRAND.slug,
  scheme: BRAND.scheme,
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  backgroundColor: BG,
  ios: {
    bundleIdentifier: BRAND.iosBundleId,
    supportsTablet: true,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: BRAND.androidPackage,
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: BG },
    ...(process.env.GOOGLE_MAPS_API_KEY
      ? { config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY } } }
      : {}),
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-localization",
    "expo-web-browser",
    ["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 180, resizeMode: "contain", backgroundColor: BG }],
    ["expo-notifications", { icon: "./assets/notification-icon.png", color: "#8B5CF6" }],
    ["expo-image-picker", { photosPermission: `Allow ${BRAND.name} to access your photos to set a profile picture.` }],
  ],
  extra: { eas: { projectId: EAS_PROJECT_ID }, hasMapsKey: Boolean(process.env.GOOGLE_MAPS_API_KEY) },
});
