# ConcertApp (working name)

Global concert discovery for web browsers and Windows desktop: discover shows worldwide, filter by country / city / date / genre / artist / venue, save favorites, follow artists, read music news and open **official** ticket links.

> **The name is a placeholder.** Change it in one place: `src/constants/brand.json` (name, slug, scheme, bundle ids). `app.config.ts` and every screen read from it.

Stack: React Native Web + Expo Router · TypeScript · Supabase (auth, Postgres + RLS, Edge Functions) · TanStack Query · Electron · electron-builder · GitHub Actions.

---

## 1. Honest status

| Area | State |
| --- | --- |
| Source code (app, Edge Functions, SQL, workflows) | Written in full, no TODO stubs. |
| Syntax of all 65 TS/TSX files | Checked. |
| Pure logic (date ranges, reminders, price formatting, filter→query) | Run and passing in Node. Jest tests live in `__tests__/`. |
| `npm install`, `tsc` against real types, `expo lint`, `jest`, running the app | **Not run yet.** The environment this was written in had no network access. CI runs them on your first push. |
| Edge Functions deployed and calls to Ticketmaster / Bandsintown / JamBase / RSS feeds | **Not run yet.** Needs your keys. Field mappings follow each provider's documented response; JamBase's access is per contract, so verify its mapping (`supabase/functions/_shared/jambase.ts`). |
| Web export and Windows installer | **Not run yet in this environment.** GitHub Actions builds these on hosted runners. |

Expect to fix small things on the first CI run (typing differences against the installed SDK, lint rules). Nothing here claims a successful build.

### Required first step: align dependency versions
`package.json` pins `expo` (`~58.0.0`) and uses `*` for the packages whose version is tied to the Expo SDK. Align them once, then commit the lockfile:

```bash
npm install
npx expo install --fix      # sets every Expo-managed package to the version this SDK expects
npx expo-doctor             # optional health check
git add package.json package-lock.json
```

---

## 2. Project structure

```
app/                      Expo Router screens
  (tabs)/                 Discover · Explore · Favorites · News · Profile (floating glass tab bar)
  event/[id].tsx          Concert details
  artist/[id].tsx         Artist profile
  search.tsx  auth.tsx    Global search · sign in / sign up
src/
  components/ui/          Design system: GlassCard, GlassButton, IconButton, Chip, SearchBar, states…
  components/             EventCard, ArtistCard, FiltersSheet, ConcertMap, pickers…
  providers/              Auth, Preferences (theme/language/location), Favorites (guest + synced)
  hooks/                  TanStack Query hooks, network state
  lib/                    api client, supabase client, secure storage, notifications, filters, dates
  i18n/                   English + Dutch
  constants/brand.ts      ← the app name and identifiers
supabase/
  migrations/             Tables + Row Level Security + avatars bucket
  functions/api/          Server-side gateway to Ticketmaster, Bandsintown, JamBase, Wikipedia, RSS
  functions/notify-followed/   Scheduled push notifications for followed artists
.github/workflows/        ci.yml · build-pc.yml
```

### How data flows (and why keys are safe)
The app never talks to Ticketmaster & co. directly. It calls one Supabase Edge Function (`api`), which holds the provider keys as **server-side secrets**, caches responses in `cached_concert_metadata`, and returns normalized events. If a refresh fails, a stale cached copy is served instead. If no provider is configured, the app shows a "Setup needed" state, never fake data.

- Discover/Explore/Search use **Ticketmaster Discovery** (concerts, artists, venues, ticket links, country/city filtering).
- **Bandsintown** (artist tour dates) and **JamBase** are optional and merge in (deduplicated) when their keys are set.
- Artist biographies come from the Wikipedia link Ticketmaster provides (shown with attribution). No link, no bio.
- News comes from public RSS feeds. Never generated.
- Prices and availability are shown only when the provider reports them.

Some labels are heuristics, documented in code: *Trending* = headliners of the highest-relevance upcoming shows; *Recently announced* = sorted by on-sale date; *Festival* = event name contains "festival".

---

## 3. Run locally

Requirements: Node.js 22 and npm. No phone, emulator, Apple account or Expo token is required for the PC targets.

```bash
npm install
npx expo install --fix
cp .env.example .env            # add Supabase URL + anon key (section 4)
npm run web                     # browser development server
npm run web:build               # production web export to dist/
npm run desktop:dev             # build web app and open Electron desktop shell
npm run desktop:dist            # create Windows installer (run on Windows)
```

The browser build uses React Native Web. The Windows app packages that same exported web app in Electron, so both targets share the same screens and data logic. Native-only features (for example Expo push notifications and the native map view) are not available in the PC builds; the web map currently displays its explanatory empty state.

Checks: `npm run typecheck` · `npm run lint` · `npm test`

---

## 4. Supabase setup

1. Create a project at <https://supabase.com/dashboard> → **New project**.
2. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `.env` as `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. (The anon key is meant to be public; Row Level Security protects the data. Never use the `service_role` key in the app.)
3. Install the CLI and link the project:
   ```bash
   npm i -g supabase          # or: brew install supabase/tap/supabase
   supabase login
   supabase link --project-ref YOUR-PROJECT-REF
   ```
4. Create the schema: `supabase db push` (applies `supabase/migrations/*`). This creates profiles, preferences, favorite artists/events, followed artists, push-token and cache tables, RLS policies (users can only read/write their own rows) and the `avatars` storage bucket.
5. **Authentication → Providers → Email**: keep enabled. If "Confirm email" is on, new users must confirm before signing in (the app tells them).
6. Set the provider secrets and deploy the functions (section 5):
   ```bash
   cp supabase/.env.example supabase/.env     # fill it in
   supabase secrets set --env-file supabase/.env
   supabase functions deploy api
   supabase functions deploy notify-followed --no-verify-jwt
   ```

Guests can use the whole app without an account; favorites then live on the device and are merged into the account on sign-in.

---

## 5. API keys

| Variable (Supabase secret) | Needed? | Where to get it |
| --- | --- | --- |
| `TICKETMASTER_API_KEY` | **Yes** | <https://developer.ticketmaster.com/> → sign up → *My Apps* → your **Consumer Key**. Free tier: 5,000 calls/day, 5 req/s (the cache helps). Ticketmaster requires attribution; the app shows "Event data: Ticketmaster". |
| `BANDSINTOWN_APP_ID` | Optional | Bandsintown API access is granted on request (<https://help.artists.bandsintown.com/en/articles/9186477-api-documentation>). Without it the provider reports `not_configured`. |
| `JAMBASE_API_KEY` | Optional | <https://data.jambase.com/>, authorised access required. Verify the mapping against your contract. |
| `NEWS_FEEDS` | Optional | Comma-separated RSS URLs. Defaults: Pitchfork, NME, Consequence, Stereogum, Billboard, Rolling Stone (feed URLs can change; override if one stops working). |
| `CRON_SECRET` | For push alerts | Any long random string. |

The existing native map integration is mobile-only. The PC/web build currently shows an explanatory map state rather than a broken map.

Check what the server sees: call the `status` action of the `api` function (it only reports configured / not configured, never the keys).

---

## 6. Notifications

- The current reminder and remote-push implementations use Expo native notification APIs and are not active in the web or Windows desktop builds.
- The Supabase `notify-followed` Edge Function is retained in the repository for a future supported notification client; it is not part of the PC build pipeline.

---

## 7. GitHub + automated PC builds

No Expo account, EAS project, Apple account, Android SDK or `EXPO_TOKEN` is needed for these targets.

### Upload to GitHub

```bash
git init && git add . && git commit -m "Initial PC app setup"
git branch -M main
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```

`.env` and `supabase/.env` are git-ignored. Never commit secrets.

### Optional GitHub Actions variables

In **Repository → Settings → Secrets and variables → Actions → Variables**, add:

| Variable | Value |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

These are public client-side values, not service-role credentials. If omitted, the app still builds but backend-powered features show the app's setup-needed state. Provider API keys remain server-side Supabase secrets (section 5).

### Workflows and downloads

- **PC app checks** (`ci.yml`): runs type checking, lint and tests on pushes to `main` and pull requests.
- **Build PC apps** (`build-pc.yml`): runs on pushes to `main`, version tags (`v*`) and manual runs from **Actions → Build PC apps → Run workflow**.
- **Web artifact**: download `concert-app-web` from the workflow run's Artifacts section. It contains the static site files.
- **Live website**: pushes to `main` also deploy the web app to GitHub Pages. Enable **Settings → Pages → Build and deployment → Source: GitHub Actions** once in the repository. The deployment URL is shown in the workflow run.
- **Windows installer**: download `concert-app-windows` from the workflow run's Artifacts section. Run `Concert-App-Setup-...-x64.exe` on Windows to install the desktop app.

The installer is built on a Windows GitHub runner. The web app is exported separately on Linux. Both use the same source and the same Supabase environment variables.

---

## 8. Renaming the app and bundle ids
Edit `src/constants/brand.json`:
```ts
name: "ConcertApp",                 // shown under the icon and in headers
slug: "concertapp",                 // Expo slug
scheme: "concertapp",               // deep-link scheme
androidPackage: "com.example.concertapp",
iosBundleId: "com.example.concertapp",
```
Replace the placeholder icons in `assets/` (`scripts/make-assets.py` generated neutral ones). Bundle ids can't be changed after a store release, so decide before you publish.

---

## 9. Troubleshooting
- **"Setup needed" on every screen**: the app has no Supabase URL/key, or the `api` function isn't deployed / has no `TICKETMASTER_API_KEY`.
- **Empty results for a country**: provider coverage differs per country. An empty state is the honest answer.
- **Notifications or native map are missing on PC**: these existing integrations use native mobile modules; they are not included in the PC targets.
- **Type or lint errors on first CI run**: run `npx expo install --fix`, then `npm run typecheck` locally and fix what the installed versions flag.
