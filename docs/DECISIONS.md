# RoadSense Architectural & Build Decisions

This log records every technical adjustment, skill installation fallback, and architectural decision made during the v2 rebuild.

---

## 2026-12-28 — Skill Installation Notes (Step 1)

1. **Impeccable (`impeccable`)**: `npx impeccable skills install` launched an interactive TUI harness selector that stalled in non-interactive execution. Used the official fallback specified in the plan: `npx --yes skills add pbakaus/impeccable --agent antigravity --yes`. Installed cleanly to `.agents/skills/impeccable`.
2. **Taste Skill (`Leonxlnx/taste-skill`)**: The repository refactored its single `taste-skill` entry into 17 focused skills. `npx skills add https://github.com/Leonxlnx/taste-skill --skill "taste-skill"` returned `[SKILLS_NO_MATCHING_SKILLS]`. Installed the core web/copy skills from the same official repo: `design-taste-frontend` and `taste-copywriting` into `.agents/skills/`.
3. **Gravitas (`udaysharmadev/Gravitas`)**: Installed via `npx skills add udaysharmadev/Gravitas --skill gravitas --agent antigravity --yes`. `doctor.py` verified `gravitas_core_detected: true` at `.agents/skills/gravitas`. (`agy` CLI native hooks are not installed on host, so Gravitas contracts and verification evidence are enforced directly in our workflow and docs.)
4. **Graphify (`graphifyy`)**: Installed via `uv tool install graphifyy` and `graphify antigravity install`. Output directory `graphify-out/` added to `.gitignore`.
5. **Superpowers, Emil Kowalski, frontend-design, web-design-guidelines**: All installed cleanly via `npx skills add ... --agent antigravity --yes` into `.agents/skills/`.

---

## 2026-12-28 — Stack & Provider Decisions

1. **Public OSRM Demo Server (`router.project-osrm.org`)**: Used behind `lib/geo/providers/osm/osrm.ts` for free routing during development and demos. Note: the public OSRM server is rate-limited and intended for demos only; production traffic should point `OSRM_BASE_URL` to a self-hosted OSRM instance or switch `NEXT_PUBLIC_ROUTER=google` once Google Maps Platform credits are available.
2. **OpenFreeMap Vector Tiles + MapLibre GL JS**: Free OpenStreetMap vector tiles via OpenFreeMap (`liberty` / `positron` for light mode, custom dark recolored style for dark mode) with visible `© OpenStreetMap contributors` attribution. Zero API keys required.
3. **Geocoding via Photon + Nominatim Fallback**: Primary geocoder is Komoot Photon biased to the Bengaluru bounding box (`[77.35, 12.75, 77.85, 13.20]`); fallback is Nominatim with debouncing (350ms) and proper `User-Agent`. Both live behind `GeocodingProvider` in `lib/geo/`.
4. **PWA First, Native Wrapper Later**: Built as a single Next.js App Router codebase with Serwist PWA support. Platform capabilities (GPS, motion, BLE, speech, vibration, push) are isolated behind `lib/device/` interfaces so a future Capacitor native wrapper can add background GPS and iOS BLE without rewriting UI screens. Limitations (web requires screen on for Ride Mode warnings; Web Bluetooth unsupported on iOS Safari) are stated honestly in the UI.
5. **Sign-In First Architecture**: All application routes (`/app/*`, `/gov/*`, `/admin/*`, `/city/*`, `/helmet`, `/how-it-works`, `/safety`) require a valid Supabase session enforced by Next.js middleware. Public routes are strictly `/`, `/auth/*`, `/demo` (only when `NEXT_PUBLIC_DEMO_MODE=true`), `/privacy`, `/terms`, and PWA static assets.
6. **Honesty & Demo Labelling**: No RoadScan AI page or fake ML confidence numbers. Helmet hardware is explicitly marked "Prototype hardware: in development" and firmware marked "UNTESTED: no hardware yet". Government portal carries a persistent "Demo city workspace: not an official government system" indicator. All seeded rows have `is_demo = true` with fictional names.
