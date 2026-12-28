# RoadSense v2 Implementation Plan

This plan breaks `docs/ROADSENSE-PLAN.md` into executable phases, tasks, and Gravitas verification gates. Every phase ends with evidence (`npm run typecheck`, `npm run lint`, `npm run build`, unit/DB/E2E tests, and multi-viewport light/dark visual checks), a local git commit, a Graphify refresh, and an update to `docs/PROGRESS.md`.

---

## Phase 0: Clone, Tag, Audit, Cleanup
- **Tasks:**
  - Clone `Kushh-Santhosh/Roadsense.git` without overwriting `ROADSENSE-PLAN.md`; copy plan to `docs/ROADSENSE-PLAN.md`.
  - Tag `v1-prototype` and branch `v2-rebuild`.
  - Write `docs/OLD-REPO-AUDIT.md` and `docs/DECISIONS.md`.
  - Preserve `logo-icon.svg` and `favicon.svg` unchanged in `public/brand/`.
  - Delete unnecessary v1 files (`n8n/`, `test-results/`, `tests/`, `public/samples/`, old `src/`, Vite configs, old migration).
  - Update `.gitignore` (`.env.local`, `playwright-report/`, `test-results/`, `.vercel`, `supabase/.temp`, `graphify-out/`).
- **Verification:** `git tag` shows `v1-prototype`; `git branch` shows `v2-rebuild`; SVG diff against `v1-prototype` is empty; `docs/OLD-REPO-AUDIT.md` exists.

## Phase 1: Next.js Scaffold, Design System, App Shells, PWA Basics
- **Tasks:**
  - Initialize Next.js (App Router, React 19, TypeScript strict), Tailwind CSS v4, Motion (`motion/react`), Lucide icons, Vaul, TanStack Query, TanStack Table, Recharts, React Hook Form + Zod, `next-intl` (EN + KN), `idb-keyval`, `next-themes`, `@serwist/next` (or PWA manifest + SW), Vitest, Playwright.
  - Generate PWA icons (192, 512, maskable, apple-touch-icon) directly from `public/brand/logo-icon.svg`.
  - Write `docs/DESIGN-SYSTEM.md` and `docs/UX-LAWS.md`.
  - Build `<Logo />` using exact v1 SVG paths, theme switcher (light/dark/system), language switcher (EN / ಕನ್ನಡ), and PWA install prompt hook + iOS hint.
  - Build responsive app shells for Welcome (`/`), Rider (`/app`), Gov (`/gov`), and Admin (`/admin`) with mobile bottom tab bar, tablet/desktop side rails, and 48px+ touch targets.
- **Verification:** `npm run typecheck && npm run lint && npm run build`; Playwright screenshots at `390x844`, `768x1024`, `1024x1366`, `1440x900` in light & dark modes; manifest & icons load cleanly.

## Phase 2: Supabase Schema, PostGIS, RLS, Functions, Jobs, Seed
- **Tasks:**
  - Initialize local Supabase (`supabase init` / `supabase start` via Docker if available; coordinate OWNER STEPS 1 & 3 for hosted project & first platform admin email).
  - Write SQL migrations in `supabase/migrations/`: PostGIS/pg_cron/pgcrypto extensions, all tables (`profiles`, `corporations`, `divisions`, `wards`, `officers`, `officer_jurisdictions`, `hazards`, `hazard_reports`, `hazard_confirmations`, `hazard_events`, `work_orders`, `work_order_media`, `sla_policies`, `ride_sessions`, `sensor_candidates`, `saved_places`, `saved_routes`, `notifications`, `push_subscriptions`, `paired_devices`).
  - Write security-definer RPCs (`public_demo_preview`, `submit_report`, `confirm_hazard`, `hazards_in_view`, `hazards_near`, `hazards_on_route`, `my_jurisdiction_ward_ids`, `gov_transition_work_order`, `gov_verify_hazard`, `gov_merge_hazards`, `gov_reject_hazard`).
  - Enable strict RLS on every table + storage buckets (`report-photos`, `work-order-photos`).
  - Add `pg_cron` jobs (15-min freshness, 15-min SLA escalation, nightly ward scorecard refresh).
  - Create `supabase/seed.sql`, `scripts/seed-demo.ts`, and `scripts/import-wards.ts` with 5 GBA corporations, ~6 divisions, ~12 demo wards with approximate polygons, ~70 hazards, ~25 work orders, fictional demo officers & riders (all `is_demo = true`).
  - Write SQL RLS & RPC tests.
- **Verification:** Local Supabase starts, migrations apply cleanly, seed runs, SQL RLS tests prove anon blocked, cross-ward officer blocked, rider privacy enforced.

## Phase 2b: Sign-In First, Auth Flows, MFA, Onboarding, `/demo`
- **Tasks:**
  - Next.js middleware enforcing session gate on all non-public routes with `next=` redirect.
  - Welcome + sign-in screen (`/`) with Email 6-digit OTP (auto-advance boxes, paste, 30s resend cooldown) and Continue with Google (honest dev fallback until OWNER STEP 2).
  - Rider 3-step onboarding (name, home area + language, permissions primer).
  - Officer invite acceptance (`/auth/invite?token=…`) + mandatory TOTP authenticator setup (QR + recovery) before `/gov` access; 12h inactivity timeout for officers.
  - Role routing (`/app`, `/gov`, `/admin`) + dual-role switcher + sign out everywhere.
  - `/demo` judge sign-in switcher (gated by `NEXT_PUBLIC_DEMO_MODE=true`, persistent Demo ribbon).
  - Write `docs/OWNER-SETUP.md` (Google OAuth + custom SMTP guide).
- **Verification:** Playwright auth tests: all protected routes redirect to `/` when signed out; role routing works; MFA gate enforced for officers; screenshots at 4 sizes × 2 themes.

## Phase 3: Map Engine (`lib/geo/` + `<RoadMap />`)
- **Tasks:**
  - Implement `lib/geo/types.ts`, `lib/geo/providers/osm/` (Photon, Nominatim fallback, OSRM), `lib/geo/providers/google/` stub + README, and provider selector via env vars.
  - Build `<RoadMap />` wrapping MapLibre GL JS + OpenFreeMap light & custom dark styles, "© OpenStreetMap contributors" attribution, custom SVG hazard pin set (severity colors, dashed stale ring, cluster bubbles, lift+pulse selected pin), blue location dot + accuracy + heading cone.
  - Wire `/app` live map: viewport hazard loading, floating search bar with recent searches, recenter/layers/filter controls, Vaul bottom sheet (phone) / left panel (tablet+desktop) for hazard details, trust timeline, ward officer info, and Supabase Realtime updates.
- **Verification:** Unit tests for `lib/geo/`; Playwright map render & interaction tests across 4 viewports × 2 themes; screenshots.

## Phase 4: Report Flow, Offline Queue, Duplicate Merge, Confirmations
- **Tasks:**
  - Implement 3-tap stationary `/app/report` flow: speed > 10 km/h moving guard + passenger/pedestrian 30-min override; camera/gallery capture; client canvas resize (≤1600px) & WebP/JPEG re-encode (strips EXIF); high-accuracy GPS + draggable pin; 6 primary hazard tiles + "More"; optional severity/note/road-side.
  - Implement IndexedDB offline queue (`idb-keyval`) with automatic sync and "Waiting to send" UI.
  - Connect `submit_report` RPC (25m / 40m waterlogging duplicate merge) and `confirm_hazard` ("Still there" / "It's gone") with optimistic UI & toasts.
  - Build `/app/reports` ("My reports") with goal-gradient progress bars and post-ride bump candidate review.
- **Verification:** Unit tests for EXIF stripping & duplicate merge logic; Playwright E2E journey 2 (report, realtime appear, duplicate merge) + journey 6 (offline queue & sync).

## Phase 5: Directions, Hazard-Aware Routing, Smoother Route, Saved Routes
- **Tasks:**
  - Build `/app/route`: from/to place search, OSRM alternative routes rendered on `<RoadMap />`, route hazard matching (`hazards_on_route` / client coordinate matcher), hazard chips ("3 hazards on route, 1 critical"), advisory **"Smoother route"** highlight, "Start ride", and "Save route".
- **Verification:** Unit tests for polyline hazard matching & smoother-route ranking; Playwright route screenshots & interaction tests.

## Phase 6: Ride Mode, Warning Engine, Voice/Vibration, Bump Candidates, Simulate Ride
- **Tasks:**
  - Implement pure, unit-tested `lib/warning-engine/` (1.5km candidate window, 25m route corridor or ±35° smoothed heading cone above 8 km/h, `max(120m, speed × 10s)` capped lead distance, 60m critical "now" cue, once-per-ride dedupe, 20s global cooldown, 80m hazard merge, >40m accuracy "about" wording).
  - Implement `lib/device/` web abstractions (location, motion, speech `en-IN`/`kn-IN` + Web Audio chime, vibration, wake lock).
  - Build `/app/ride`: heading-up 3D-tilted map, high-contrast cockpit, 72px+ touch targets, moving lock (>10 km/h disables non-essential controls), accelerometer bump candidate recording + post-ride review sheet, and "Simulate ride" mode (1x/2x/5x along real Bengaluru route, clearly labelled "Simulated location").
- **Verification:** Vitest unit suite for warning engine; Playwright E2E journey 1 (sign in → search → route → simulate ride → assert speech & helmet simulator → end ride → review bump candidate).

## Phase 7: Connected Devices (Helmet BLE, Simulator, Car Speakers, Firmware)
- **Tasks:**
  - Write `docs/HELMET-PROTOCOL.md` and implement byte-exact BLE protocol v1 encoder/decoder in `lib/ble/` with Vitest tests.
  - Implement Web Bluetooth pairing (`requestDevice`, battery/status/config characteristics, exponential-backoff reconnect, honest Safari/iOS fallback).
  - Build custom SVG Virtual Helmet Simulator driven by the exact encoded BLE bytes (rings + chime).
  - Build `/app/devices` (helmet pairing, test buzz/critical, intensity slider, car speakers test + Ride Mode car layout toggle).
  - Author `hardware/helmet-module/` Arduino-ESP32 + NimBLE-Arduino + Adafruit DRV2605 sketch, wiring table, BOM, safety notes, and prominent **"UNTESTED: no hardware yet"** README.
- **Verification:** Vitest byte-exact protocol tests; simulator screenshots; `arduino-cli` compile check if available (or documented honestly in README).

## Phase 8: Government Portal & Platform Admin
- **Tasks:**
  - Build `/gov` console: collapsible sidebar, jurisdiction switcher, ⌘K command palette, persistent "Demo city workspace: not an official government system" header badge.
  - Build `/gov` overview, `/gov/queue` (TanStack Table, filters, saved views, bulk verify/merge/assign, side drawer, J/K/V/A/M shortcuts), `/gov/map` (ward polygons, heatmap, lasso bulk-assign), `/gov/hazards/[id]` (case file, trust timeline, duplicates, SLA clock, internal notes), `/gov/work-orders` (Kanban board), `/gov/field` (mobile field view with 50m GPS proof check & before/after upload), `/gov/analytics` (Recharts charts + CSV/PDF export), `/gov/team`, `/gov/profile`, `/gov/settings`.
  - Build `/admin` (corporations, divisions, wards GeoJSON upload, officers & invites, SLA policies, demo reset, audit log).
- **Verification:** Playwright E2E journeys 3, 4, 5 (full lifecycle repair + 2-rider confirmation, overdue escalation, cross-ward access denial); multi-viewport screenshots.

## Phase 9: Story Pages & Welcome Landing Experience
- **Tasks:**
  - Build custom lightweight WebGL wet-asphalt + orange road-line hero shader (<4KB, pauses off-screen, static fallback for reduced-motion/no-WebGL) and CSS/SVG phone mockup with live Bengaluru MapLibre preview.
  - Build welcome page scroll story (Ramamurthy Nagar → Koramangala 4 scenes using real UI), "Three ways to be warned", "For city teams" (demo-labelled), honest "Where we are" strip, footer with GitHub & OSM attribution.
  - Build `/city` (5 corporations + demo wards scorecard), `/city/[wardSlug]`, `/helmet`, `/how-it-works`, `/safety`, `/privacy`, `/terms`.
- **Verification:** Anti-AI-slop audit; Lighthouse mobile targets on `/`, `/app`, `/gov`; screenshots at 4 sizes × 2 themes.

## Phase 10: Notifications, Push, Settings, Privacy/Deletion, Kannada i18n
- **Tasks:**
  - Generate local VAPID keys into `.env.local` (never print private key); implement Web Push route handler (`web-push`) + subscription toggle.
  - Build `/app/alerts`, `/app/me`, `/app/settings` (elastic alert-distance slider 100–500m, voice/language/vibration, hazard filters, quiet hours, download my data JSON, delete account keeping reports anonymous as "A rider").
  - Complete English & Kannada (`kn`) translations across all rider UI and voice prompts.
- **Verification:** Unit/E2E tests for settings persistence, data export, account deletion, Kannada switching, and push subscription flow.

## Phase 11: Full Hardening, Click Audit, Visual Review, Final Report
- **Tasks:**
  - Run automated Playwright click audit across every route and role (zero console errors, zero failed network requests, zero dead buttons).
  - Run axe-core accessibility audit (zero serious/critical violations) and Lighthouse mobile checks.
  - Run security self-check (ID tampering, wrong-role RPCs, oversized/non-image uploads, XSS payloads in notes).
  - Visually inspect all screenshots in `docs/screenshots/` and fix any remaining polish issues.
  - Rewrite `README.md` with honest status table and screenshots.
  - Write `docs/FINAL-REPORT.md` with Gravitas evidence receipts.
- **Verification:** `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, `npm run test:e2e`, axe-core, and Lighthouse all green.
