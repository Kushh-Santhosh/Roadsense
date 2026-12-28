# RoadSense v1 Prototype Audit

**Date:** 28 December 2026  
**Source Tag:** `v1-prototype`  
**Branch:** `v2-rebuild`

This audit documents every major area of the v1 Vite + React + Leaflet prototype before cleaning up for the v2 Next.js + Supabase + MapLibre rebuild.

---

## 1. What Was Kept (Carried Into v2)

| Asset / Logic | v1 Location | v2 Disposition |
|---|---|---|
| **RoadSense Vector Mark** | `public/logo-icon.svg`, `public/favicon.svg`, `src/components/Logo.tsx` | Moved unchanged to `public/brand/logo-icon.svg` and `public/brand/favicon.svg`. Exact SVG paths (`M26 78V42...`, centerline, apex waypoint circles) and light/dark inversion preserved in the new `<Logo />` component. PWA icons (192, 512, maskable, apple-touch) generated from `logo-icon.svg`. |
| **Brand Colors** | `tailwind.config.js` | Core navy `#142536`, orange `#F28C28`, warm off-white `#F8FAFC` carried into v2 design tokens alongside semantic severity tokens. |
| **Hazard Categories** | `src/types/index.ts` | Retained real categories (`pothole`, `waterlogged_road`, `open_drain`, `damaged_manhole`, `road_construction`, `loose_gravel_debris`, `uneven_surface`, `road_cracks`, `fallen_tree_obstruction`, `damaged_edge`, `other`). Dropped legacy compatibility aliases (`waterlogging`, `open_manhole`, `fallen_tree_debris`, `exposed_utility`). |
| **8-Stage Trust Lifecycle & Freshness** | `README.md`, `src/services/storageService.ts` | Retained `NEWLY_REPORTED` → `CONFIRMED_RESOLVED`. Waterlogged hazards go `STALE_NEEDS_RECONFIRMATION` after 24h; structural defects after 7 days. Stale never implies fixed. |
| **Ride Mode Philosophy** | `src/pages/RideModePage.tsx`, `src/services/sensorService.ts` | Retained eyes-on-the-road approach: ahead-of-time voice + vibration warnings, once-per-ride hazard deduplication, bump candidates reviewed strictly post-ride. |
| **Honest Waterlogging Copy** | `README.md`, `src/services/routingService.ts` | Retained: *"Waterlogged road ahead. Road surface may be uneven. Proceed carefully."* |
| **Core Math** | `src/services/storageService.ts`, `src/services/sensorService.ts` | Ported Haversine distance and accelerometer vertical-spike (`zDelta`) math into pure, unit-tested v2 modules. |

---

## 2. File-by-File Inventory & Findings (What Worked vs. What Was Fake)

### Frontend Shell & Routing (`src/App.tsx`, `src/pages/*`, `src/components/*`)
- **What worked:** React Router v6 SPA with 24 routes covering landing, rider views, and an admin mock console. Clean brand palette and readable layout.
- **What was fake / limited:**
  - `LoginPage.tsx`, `SignupPage.tsx`, and `ProfilePage.tsx` used a client-side `localStorage` user switcher (`setCurrentUser`) that allowed anyone to switch to `authority` or `admin` with zero authentication.
  - `LeafletMap.tsx` used raster OSM tiles via Leaflet without smooth rotation, 3D tilt, vector styling, or dark basemaps.

### Services (`src/services/*`)
- `storageService.ts` (909 lines): Entire "database" lived in `localStorage` (`roadsense_hazards_v2`). No persistence across devices, no real multi-user state, no server-side validation.
- `aiDetectionService.ts` & `RoadScanAIPage.tsx`: Client-side pixel-luminance heuristic dressed up as an RDD2022 AI road scanner. No ML model was connected. **Removed completely per honesty rules.**
- `n8nService.ts` & `AdminAutomationPage.tsx`: Simulated n8n webhook executions in the browser when `VITE_N8N_WEBHOOK_URL` was unset. **Removed; replaced by real Supabase `pg_cron` jobs.**
- `routingService.ts`: Called public OSRM with a fallback jittered straight-line polyline and hardcoded `PRESET_ROUTES`. **Removed; replaced by `lib/geo/` provider abstraction with real search, alternatives, and hazard-aware routing.**
- `sensorService.ts`: Good foundation for `DeviceMotionEvent` and `speechSynthesis`, but coupled directly to `StorageService` and lacked heading-cone checks, route-polyline matching, and BLE helmet output. **Rebuilt as pure `lib/warning-engine/` + `lib/device/`.**

### Data & Assets (`src/data/seedData.ts`, `public/samples/*`)
- `seedData.ts`: Hardcoded demo records using real people's names (`user-kushal`, etc.). **Removed; v2 uses strictly fictional names and `is_demo = true` flags in Postgres.**
- `public/samples/*.svg`: Illustrative vector diagrams for RDD2022 classes. **Removed.**

### Infrastructure & Tests (`supabase/`, `n8n/`, `tests/`, `test-results/`)
- `supabase/migrations/20261031_roadsense_init.sql`: Draft schema without PostGIS geography columns, without GBA corporations/divisions/wards/jurisdictions, without work orders/SLAs, and with permissive public `SELECT USING (true)` RLS policies. **Replaced with full v2 PostGIS + strict RLS migrations.**
- `n8n/`: Three workflow JSONs replaced by Postgres `pg_cron` jobs. **Removed.**
- `tests/` & `test-results/`: Custom Puppeteer scripts and artifacts. **Replaced with Vitest + Playwright + axe-core + Lighthouse.**

---

## 3. Cleanup Verification

- `v1-prototype` git tag created on the original commit before any deletion.
- `public/brand/logo-icon.svg` and `public/brand/favicon.svg` preserved byte-for-byte from `public/`.
- Deleted: `n8n/`, `test-results/`, `tests/`, `public/samples/`, `src/`, `index.html`, `vite.config.ts`, `postcss.config.js`, `tailwind.config.js`, `supabase/migrations/20261031_roadsense_init.sql`.
