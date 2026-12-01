/**
 * Single source of truth for the app's identity.
 * The final name is still undecided: change it HERE (and the identifiers below)
 * and everything else (app.config.ts, headers, About screen) follows.
 */
export const BRAND = {
  name: "ConcertApp",
  slug: "concertapp",
  scheme: "concertapp",
  tagline: "Find your next live show",
  androidPackage: "com.example.concertapp",
  iosBundleId: "com.example.concertapp",
} as const;
