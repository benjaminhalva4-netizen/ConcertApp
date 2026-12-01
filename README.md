# ConcertApp (working name)

Global concert discovery for Android and iOS: discover shows worldwide, filter by country / city / date / genre / artist / venue, save favorites, follow artists, read music news and open **official** ticket links.

> **The name is a placeholder.** Change it in one place: `src/constants/brand.ts` (name, slug, scheme, bundle ids). `app.config.ts` and every screen read from it.

Stack: React Native + Expo (Expo Router) · TypeScript · Supabase (auth, Postgres + RLS, Edge Functions) · TanStack Query · Expo Notifications · EAS Build · GitHub Actions.

---

## 1. Honest status

| Area | State |
| --- | --- |
| Source code (app, Edge Functions, SQL, workflows) | Written in full, no TODO stubs. |
| Syntax of all 65 TS/TSX files | Checked. |
| Pure logic (date ranges, reminders, price formatting, filter→query) | Run and passing in Node. Jest tests live in `__tests__/`. |
| `npm install`, `tsc` against real types, `expo lint`, `jest`, running the app | **Not run yet.** The environment this was written in had no network access. CI runs them on your first push. |
| Edge Functions deployed and calls to Ticketmaster / Bandsintown / JamBase / RSS feeds | **Not run yet.** Needs your keys. Field mappings follow each provider's documented response; JamBase's access is per contract, so verify its mapping (`supabase/functions/_shared/jambase.ts`). |
| EAS builds (APK / AAB / iOS) | **Not run yet.** They need your Expo account and token. |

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
.github/workflows/        ci.yml · build-android.yml · build-ios.yml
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

Requirements: Node 22, an Android phone/emulator or iPhone/simulator.

```bash
npm install && npx expo install --fix
cp .env.example .env            # fill in the Supabase URL + anon key (section 4)
npx expo run:android            # or: npx expo run:ios   (development build)
```
Expo Go is not used: this app relies on native modules (maps, notifications), so run a development build (`expo run:*`) or an EAS `development` profile build.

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

The Android map needs a **Google Maps SDK for Android** key (`GOOGLE_MAPS_API_KEY`, build-time; iOS uses Apple Maps). Without it the Map toggle shows an explanatory message instead of a broken map.

Check what the server sees: call the `status` action of the `api` function (it only reports configured / not configured, never the keys).

---

## 6. Notifications

- Permission is requested only when you flip a switch in **Profile → Notifications**.
- **Concert reminders**: local notifications the evening before each saved concert (works for guests, no server).
- **Followed artists / tour alerts**: remote push through Expo. Needs an account, a real device and an EAS project id (section 7). The `notify-followed` function checks followed artists for *new* concerts and pushes only genuine new ones (the first run per artist just records what exists). Schedule it with `supabase/cron.example.sql`.

---

## 7. GitHub + automated builds

### One-time Expo setup
```bash
npm i -g eas-cli && eas login
eas init                       # prints your EAS project id
```
Paste the id into `app.config.ts` (`EAS_PROJECT_ID`). It is not a secret.

Then, in the Expo dashboard (**Project → Environment variables**), add for both `preview` and `production`:
`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (visibility *Plain text*), and optionally `GOOGLE_MAPS_API_KEY`. Cloud builds read them from here, not from GitHub.

Create a token at <https://expo.dev/settings/access-tokens>.

### Upload to GitHub
```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```
`.env` and `supabase/.env` are git-ignored. Never commit them.

### GitHub Secrets (repo → Settings → Secrets and variables → Actions)
| Secret | Purpose |
| --- | --- |
| `EXPO_TOKEN` | **Required** for every build workflow. |

That's the only secret the workflows need. Provider keys stay in Supabase; public app values stay in EAS.

### Workflows
- **CI** (`ci.yml`): on every push/PR: install, type check, lint, tests.
- **Build Android** (`build-android.yml`): *Actions → Build Android → Run workflow* → choose `apk`, `aab` or `both`. Pushing a tag like `v1.0.0` builds both. It runs the checks, builds on EAS, downloads the result and attaches it as a workflow artifact (`android-apk`, `android-aab`).
- **Build iOS** (`build-ios.yml`): manual only, see below.

### Download and install the APK
1. Open the finished run under **Actions**, scroll to **Artifacts**, download `android-apk` (a zip), unzip.
2. Copy `app-preview.apk` to the phone, open it, and allow "Install unknown apps" for your file manager/browser when asked.

The `.aab` (`android-aab`) is for Google Play: upload it in the Play Console (create the app, set the package id from `src/constants/brand.ts`). The first production build asks EAS to create a signing keystore; run `eas build -p android --profile production` once locally to let it do that interactively, or let EAS manage credentials.

### iOS
Requires a paid Apple Developer account.
1. Set your bundle id in `src/constants/brand.ts`.
2. Run once locally and answer the credential prompts: `eas build --platform ios --profile production` (EAS creates certificates/profiles).
3. For installs on test devices use the `preview` profile after `eas device:create` registers them (ad hoc), or distribute through TestFlight (`eas submit -p ios`).
4. After that, *Actions → Build iOS → Run workflow* repeats the build non-interactively. An `.ipa` can't be sideloaded like an APK, hence no artifact download.

---

## 8. Renaming the app and bundle ids
Edit `src/constants/brand.ts`:
```ts
name: "ConcertApp",                 // shown under the icon and in headers
slug: "concertapp",                 // EAS/Expo slug
scheme: "concertapp",               // deep-link scheme
androidPackage: "com.example.concertapp",
iosBundleId: "com.example.concertapp",
```
Replace the placeholder icons in `assets/` (`scripts/make-assets.py` generated neutral ones). Bundle ids can't be changed after a store release, so decide before you publish.

---

## 9. Troubleshooting
- **"Setup needed" on every screen**: the app has no Supabase URL/key, or the `api` function isn't deployed / has no `TICKETMASTER_API_KEY`.
- **Empty results for a country**: provider coverage differs per country. An empty state is the honest answer.
- **Push registration fails**: needs a real device, an account, and a real `EAS_PROJECT_ID`.
- **Type or lint errors on first CI run**: run `npx expo install --fix`, then `npm run typecheck` locally and fix what the installed versions flag.
