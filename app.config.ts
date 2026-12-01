import type { ConfigContext, ExpoConfig } from "expo/config";
// Plain JSON via require: Expo evaluates this file with Node directly, which cannot resolve TypeScript imports.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const BRAND: { name: string; slug: string; scheme: string; androidPackage: string; iosBundleId: string } = require("./src/constants/brand.json");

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
  web: { bundler: "metro", output: "single", favicon: "./assets/favicon.png", backgroundColor: BG },
  // Set EXPO_BASE_URL to the GitHub Pages repository path during CI deployment.
  experiments: { baseUrl: process.env.EXPO_BASE_URL ?? "/" },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-localization",
    "expo-web-browser",
    ["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 180, resizeMode: "contain", backgroundColor: BG }],
    ["expo-notifications", { icon: "./assets/notification-icon.png", color: "#8B5CF6" }],
    ["expo-image-picker", { photosPermission: `Allow ${BRAND.name} to access your photos to set a profile picture.` }],
  ],
  extra: { hasMapsKey: Boolean(process.env.GOOGLE_MAPS_API_KEY) },
});
