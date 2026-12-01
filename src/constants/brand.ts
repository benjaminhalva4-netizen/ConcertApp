import brand from "./brand.json";

/**
 * Single source of truth for the app's identity: edit src/constants/brand.json.
 * (It is JSON so that app.config.ts can read it without a TypeScript import.)
 */
export const BRAND = brand;
