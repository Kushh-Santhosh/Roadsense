# RoadSense

> **Know the road before it surprises you.**

A community road-hazard reporting and early-warning platform for Bengaluru two-wheeler riders, car drivers, and city road engineers. Built for the **T-Hub / MBRDI Climate Tech Student Launchpad** (Road Safety and Human-Centric Mobility, Road Conditions & Street Hazards).

Core journey: **REPORT → VERIFY → WARN → ASSIGN → FIX → CONFIRM**.

---

## Honest Status Table

| Capability | Status | Notes |
|---|---|---|
| Website & installable app (PWA) | **Works today** | Next.js 16 + Serwist service worker + manifest & icons generated from the original RoadSense vector mark. |
| Free OpenStreetMap maps, search & routing | **Works today** | MapLibre GL JS + OpenFreeMap vector tiles (light & dark), Photon + Nominatim geocoding, OSRM routing with alternatives — all behind `src/lib/geo/`. Zero paid keys. Public OSRM server is for demos only. |
| Sign-in first & role gates | **Works today** | Email 6-digit OTP + Google OAuth button (activates once OAuth creds are added) + invite-only officer portal with mandatory TOTP MFA + `/demo` switcher (disabled in production). |
| Stationary 3-tap reporting & offline queue | **Works today** | Moving guard (>10 km/h) with passenger/pedestrian override, client-side resize (≤1600px) & EXIF stripping, IndexedDB offline queue, PostGIS duplicate merge (25 m / 40 m waterlogging). |
| Ride Mode & voice/vibration warnings | **Works today** | Heading-up 3D-tilted map, pure unit-tested warning engine, EN & Kannada (`kn-IN` fallback) speech + chime, vibration, Simulate ride (1x/2x/5x), post-ride bump summary. Web apps require the screen kept on. |
| Car speakers audio alerts | **Works today** | Plays through any car Bluetooth audio paired with the phone. No Android Auto / CarPlay integration claimed. |
| Clip-on helmet module (BLE + firmware) | **Prototype** | Full BLE protocol v1 (`docs/HELMET-PROTOCOL.md`), Web Bluetooth client (Chrome/Edge on Android/desktop; unsupported on iOS Safari), on-screen Virtual Helmet Simulator, and ESP32-C3 Arduino sketch (`hardware/helmet-module/`). **UNTESTED: no physical hardware built or road-tested yet.** |
| Government portal & city scorecard | **Demo workspace** | Ward-scoped Postgres RLS, 5 Greater Bengaluru Authority corporations, 12 demo wards with approximate polygons, 70 seeded hazards, 25 work orders (all `is_demo = true`). **Not an official government integration.** |
| AI road-damage detection (RoadScan) | **Removed** | The old illustrative RoadScan page was removed. RoadSense makes zero fake AI claims. |
| Background GPS & iOS helmet BLE | **Future** | Planned via a Capacitor native wrapper sharing `src/lib/device/`. |

---

## Tech Stack

- **App:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `next-intl` (English & ಕನ್ನಡ), `next-themes` (light/dark/system), Serwist PWA
- **Maps & Geo:** MapLibre GL JS (`react-map-gl/maplibre`), OpenFreeMap vector tiles, Photon / Nominatim geocoding, OSRM routing — abstracted under `src/lib/geo/` with a Google Maps stub in `src/lib/geo/providers/google/`
- **Backend:** Supabase (PostgreSQL 15 + PostGIS, Auth + TOTP MFA, Storage, strict Row Level Security on every table, `pg_cron` freshness & SLA jobs, Realtime)
- **Hardware / Audio:** Web Bluetooth API, Web Speech API (`en-IN` / `kn-IN`), Web Audio API, `hardware/helmet-module/` ESP32-C3 + DRV2605L sketch
- **Testing:** Vitest (unit), Postgres SQL RLS/RPC test suite, Playwright + `@axe-core/playwright` (phone, tablet portrait, tablet landscape, desktop)

---

## Local Development Setup

### Prerequisites
- Node.js LTS & npm
- Docker Desktop (for local Supabase)
- Supabase CLI (`brew install supabase/tap/supabase`)

### Run locally

```bash
# 1. Install dependencies
npm install

# 2. Start local Supabase (Postgres + PostGIS + Auth + Storage + Mailpit)
supabase start

# 3. Copy local keys into .env.local (never commit .env.local)
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY from `supabase status`

# 4. Seed demo users & local platform admin
ADMIN_EMAIL="your-email@example.com" npm run seed:demo

# 5. Start the dev server
npm run dev
```

Open `http://127.0.0.1:3000`. Click **Try the demo** (or visit `/demo`) to switch between the fictional Demo Rider, Koramangala Ward Engineer, South Division Head, Bengaluru South Chief Engineer, Field Engineer, and Platform Admin accounts.

See [docs/OWNER-SETUP.md](docs/OWNER-SETUP.md) for hosted Supabase, Google OAuth, and custom SMTP setup.

---

## Verification Commands

```bash
npm test                                    # Vitest unit tests (geo, routing, photo pipeline, warning engine, BLE protocol)
npm run typecheck                           # TypeScript strict check
npm run lint                                # ESLint (React 19 + Next.js rules)
npm run build                               # Production build + Serwist service worker bundle
npm run test:e2e                            # Playwright E2E, click audit, security & axe-core checks

# Database RLS & RPC tests (requires running local Supabase container)
docker exec -i supabase_db_roadsense psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f - < supabase/tests/rls_and_rpc.test.sql
```

---

## Screenshots

Captured across phone (`390×844`), tablet portrait (`768×1024`), tablet landscape (`1024×1366`), and desktop (`1440×900`) in light and dark modes under `docs/screenshots/`:
- Welcome & Auth: `docs/screenshots/phase-2b/`
- Live Bengaluru Map (OpenFreeMap + custom SVG pins & clusters): `docs/screenshots/phase-3/`
- Report Flow, Ride Mode (3D dark Indiranagar track), & Helmet Simulator: `docs/screenshots/phase-4-7/`
- Government Portal & Demo City Scorecard: `docs/screenshots/phase-8-11/`

---

## License & Attribution

Developed for the T-Hub Climate Tech Launchpad & MBRDI Mobility Challenge.  
Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors · Vector tiles by [OpenFreeMap](https://openfreemap.org/).
