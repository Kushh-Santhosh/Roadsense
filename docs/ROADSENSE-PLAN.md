# RoadSense: phased build plan (for Antigravity)

**Version:** 28 Dec 2026 · **Lives at:** `docs/ROADSENSE-PLAN.md` inside the project (keep a copy there after cloning).

You are the engineer building **RoadSense** as a flagship product, inside the folder that is open right now (`~/Desktop/ROADSENSE` on the owner's MacBook). Everything you need is in this file. Read all of it before you write any code. Do not ask the owner questions that this file already answers. Ask only at the gates marked **OWNER STEP**.

**Three decisions from the owner that shape everything:**
1. **Free open maps only for now.** Use OpenStreetMap-based maps (no Google Maps key, no paid map service). Put every map feature behind a small provider layer so Google Maps can be swapped in later if the team gets Google Maps credits (section 4.1).
2. **Sign in first.** Anyone who opens RoadSense sees the welcome and sign-in screen first. Nothing inside the app works without an account (section 7.0).
3. **Website and app, both.** One codebase that works as a normal website in any browser and installs as an app on phones (PWA). A native Android/iPhone wrapper comes later (section 10.3).

---

## 0. Skills and rules you must load first (every session, every phase)

The first prompt installs these. If any is missing, install it before Phase 1. Then actually follow them for every screen and every phase. Naming them is not enough: before each phase, open the relevant skill files and apply their checklists.

**Process and verification**
1. **Gravitas** (github.com/udaysharmadev/Gravitas). Install: `npx skills add udaysharmadev/Gravitas --skill gravitas --agent antigravity --yes`, then run its `doctor.py`. Use its task contracts for every phase, and never write "verified" without the evidence it asks for (command output, screenshots, test results).
2. **Graphify** (official PyPI package `graphifyy`, two y's; the command is `graphify`). Install: `uv tool install graphifyy` (or `pipx install graphifyy`), then `graphify antigravity install`, then run `/graphify .` to build the graph into `graphify-out/` (add it to `.gitignore`). Refresh it at the end of every phase and use it before changing shared code (types, database, map layer, auth, BLE layer).
3. **obra/superpowers**: brainstorming, writing-plans, executing-plans, systematic-debugging, verification-before-completion, test-driven-development, requesting-code-review. Install: `npx skills add obra/superpowers --agent antigravity --yes`.

**Design**
4. **Impeccable** (`npx impeccable skills install` from the project root; fallback `npx skills add pbakaus/impeccable`), **Taste Skill** (`npx skills add https://github.com/Leonxlnx/taste-skill --skill "taste-skill"`), **Emil Kowalski's animation skills** (`npx skills add emilkowalski/skills`), **frontend-design** (`npx skills add anthropics/skills --skill frontend-design`), **web-design-guidelines** (`npx skills add vercel-labs/agent-skills --skill web-design-guidelines`).
5. **Anti-AI-slop check** on every screen before calling it done (use an unslop skill if one is installed; this list always applies): no purple/blue "AI" gradients, no glass cards stacked on glass, no emoji as icons, no generic three-column feature grids with icon + title + two lines, no fake testimonials or logos, no lorem ipsum or placeholder stats, no centered-everything hero, no random floating 3D shapes, consistent radius and spacing, real copy written for RoadSense riders and engineers.

If an install command fails (wrong repo name or the tool changed), search for the skill's official repository, install it from there, and note what you did in `docs/DECISIONS.md`. Do not skip a skill silently.

**UX laws (apply on every screen, write down where each one is applied in `docs/UX-LAWS.md`)**
- **Hick's law:** few choices at once. The report screen shows 6 big hazard categories, the rest under "More". One primary action per screen.
- **Postel's law:** accept messy input, give clean output. Search accepts area names, landmarks, pin codes, typos. The report pin can be dragged. Any photo format and size is accepted and compressed.
- **Tesler's law:** the system carries the complexity. GPS, ward, address, duplicate merging, freshness and routing to the right officer all happen automatically.
- **Goal-gradient:** show progress. Report flow shows steps left; work orders show a progress bar; riders see their report move toward "Fixed".
- **Doherty threshold:** every tap answers in under 400 ms. Optimistic UI, skeletons, instant map feedback.

**Hard rules**
- Phone, tablet (many users are on tablets) and desktop must all be perfect. Check every page at 390x844, 768x1024, 1024x1366 and 1440x900, in light and dark mode.
- Click every button and every link yourself in a real browser. Nothing ships that you have not clicked.
- Catch polish problems yourself: spacing on phones, overlapping bars and sheets, popups that clip, text that wraps badly, anything that looks AI-generated. Do not wait to be told.
- Do not push to GitHub, deploy, create accounts, buy anything, or enter payment details. Those are **OWNER STEPS**.
- Never print, log or commit secret keys (Supabase service role key, VAPID private key). Keep them in `.env.local`, which stays git-ignored.

---

## 1. What RoadSense is

**RoadSense: Know the road before it surprises you.**

A community road-hazard reporting and early-warning platform for Bengaluru two-wheeler riders (and car drivers). Riders report hazards with their current GPS location and a photo. The community confirms them. Approaching riders get warned in time, by voice, by phone vibration, through a clip-on helmet module, or through their car's speakers. City engineers see every report for the wards they are in charge of, assign the repair, upload proof, and riders confirm the fix.

It was selected in the top 40 of the T-Hub / MBRDI Climate Tech Student Launchpad (Road Safety and Human-Centric Mobility, Road Conditions & Street Hazards). Official question: *"How might we help riders anticipate and safely navigate unexpected road hazards?"*

Core journey: **REPORT → VERIFY → WARN → ASSIGN → FIX → CONFIRM**.

### Users
1. **Riders** (main users): daily scooter and motorcycle commuters, students, delivery riders. Also car drivers.
2. **City engineers** (government portal): the officer in charge of a ward, their division head, and the corporation's leadership, under the Greater Bengaluru Authority's five city corporations.
3. **Field engineer / contractor**: does the repair, uploads before/after proof from a phone.
4. **RoadSense platform admin**: sets up corporations, wards and officer accounts.
5. **Visitors before sign-in**: see only the welcome + sign-in screen and its product story.

---

## 2. Honesty rules (these appear in the product copy too)

The product must be impressive *and* honest. Judges and mentors will check.

1. The **helmet module is a planned prototype**, not built or road-tested. The app supports it through Web Bluetooth and a full on-screen simulator. Label it "Prototype hardware: in development" wherever it appears.
2. **Car alerts** work today the simple way: the phone speaks the warning, and if the phone is paired to the car's Bluetooth, it plays through the car speakers. No claim of a car-maker integration, Android Auto or CarPlay.
3. **There is no real integration with the Greater Bengaluru Authority (GBA), the old BBMP, or any city corporation.** The government portal is a working demonstration with seeded demo areas and demo officer accounts. Put a small "Demo city workspace: not an official government system" label in the portal header and on the city scorecard pages.
4. **No AI road-damage detection.** The old "RoadScan" page claimed an illustrative model that was not connected. Remove it. Do not add any fake AI confidence numbers anywhere.
5. **Seed data is demo data.** Every seeded hazard, officer and statistic carries `is_demo = true` and shows a small "Demo" tag in admin views. Never present demo counts as real city data. No invented survey results, quotes, accident-reduction claims, partners or customers.
6. Do not claim RoadSense is the first of its kind, or that Google Maps or Waze have no hazard reports. RoadSense's difference is the full lifecycle: freshness, community confirmation, ward-level accountability and rider-first warnings.
7. Riders never type or tap while moving. Reporting is allowed only when stopped (or when the user says they are a passenger or pedestrian).

---

## 3. Phase 0: get the code, save the old version, clean up

1. Get the code into this folder. The folder holds only this plan file (and maybe editor or skill files), so clone into a temporary folder and move everything in, including `.git`, without overwriting this plan:
   ```bash
   git clone https://github.com/Kushh-Santhosh/Roadsense.git /tmp/roadsense-clone
   rsync -a --ignore-existing /tmp/roadsense-clone/ ./
   rm -rf /tmp/roadsense-clone
   git status
   ```
   Then copy this plan to `docs/ROADSENSE-PLAN.md` and treat that copy as the source of truth.
2. Save the old prototype so nothing is lost: `git tag v1-prototype` and create a working branch `git checkout -b v2-rebuild`. Do not push.
3. Read the old code fully and write `docs/OLD-REPO-AUDIT.md` (what each file did, what worked, what was fake). Then clean up:

**KEEP (carry into v2)**
| What | Where it lives now | Notes |
|---|---|---|
| The logo, exactly as drawn | `public/logo-icon.svg`, `public/favicon.svg`, the SVG paths in `src/components/Logo.tsx` | Do not redraw, recolor or animate the mark. Keep the light/dark versions from `Logo.tsx`. Move the SVGs to `public/brand/` and rebuild a clean `<Logo />` component from the same paths. Generate PWA icons (192, 512, maskable, apple-touch) from `logo-icon.svg`. |
| Brand colors | `tailwind.config.js` | Navy `#142536`, orange `#F28C28`. These become the core tokens (see section 6). |
| Hazard categories | `src/types/index.ts` | Keep the real categories, drop the "backward compatibility" aliases (`waterlogging`, `open_manhole`, `fallen_tree_debris`, `exposed_utility`). |
| 8-stage trust lifecycle and freshness rules | README, `storageService.ts` | Waterlogged roads go stale after 24 hours without a fresh confirmation; structural defects after 7 days. Stale never means fixed. |
| Ride Mode philosophy | `RideModePage.tsx`, `sensorService.ts` | Voice + vibration ahead of the hazard, each hazard announced once per ride, bump candidates reviewed only after the ride ends. |
| Honest copy and the waterlogging wording | README | "Waterlogged road ahead. Road surface may be uneven. Proceed carefully." |
| Haversine distance and bump-detection logic | `storageService.ts`, `sensorService.ts` | Port the math, not the code structure. |

**DELETE**
- `n8n/` (workflows are replaced by database jobs), `test-results/`, `tests/` (old Puppeteer scripts; replaced by Playwright), `public/samples/` (illustrative SVGs pretending to be road samples).
- RoadScan: `src/pages/RoadScanAIPage.tsx`, `src/services/aiDetectionService.ts`.
- `src/services/n8nService.ts`, `src/pages/admin/AdminAutomationPage.tsx`.
- The localStorage "database" (`storageService.ts`) and the hard-coded `seedData.ts` (real people's names are used in demo users; remove them, new seeds use clearly fictional names).
- Leaflet, react-leaflet, the `PRESET_ROUTES` fake routing, and the role switcher that let anyone become "authority".
- Every remaining old page after its v2 replacement exists. The v2 app is a rewrite, not a reskin.

4. Update `.gitignore` (add `.env.local`, `playwright-report/`, `test-results/`, `.vercel`, `supabase/.temp`).

---

## 4. Tech stack (decided; do not swap without writing why in `docs/DECISIONS.md`)

| Layer | Choice | Why |
|---|---|---|
| App framework | **Next.js (App Router, latest stable) + TypeScript strict + React 19** | SEO for the welcome page, server routes for push notifications, middleware for role gates. Map screens are client components. |
| Styling | **Tailwind CSS v4** + **shadcn/ui** primitives | Works with the component sources below. |
| Animation | **Motion** (`motion/react`), following the Emil Kowalski skill | Short, purposeful, spring-based; respect `prefers-reduced-motion`. |
| Map | **MapLibre GL JS** via `react-map-gl/maplibre` | Free and open source. Same OpenStreetMap data the old app showed through Leaflet, but with vector tiles, smooth zoom, rotation and 3D tilt, so it feels like Google Maps. |
| Map tiles | **OpenFreeMap** styles (OpenStreetMap data; no key, no account) | Use its Liberty/Positron styles for light; for dark, use its dark style if offered, otherwise build a dark variant by recoloring the Positron style JSON. Keep "© OpenStreetMap contributors" attribution visible. |
| Search (geocoding) | **Photon** (komoot, OpenStreetMap data) biased to the Bengaluru bounding box; fallback **Nominatim** (max 1 request per second, proper User-Agent, debounce 350 ms) | Free. Behind the provider layer (4.1). |
| Routing | **OSRM** public server (`router.project-osrm.org`), `alternatives=true&steps=true&overview=full` | Free demo server; behind the provider layer so a self-hosted OSRM or Google can replace it. Note in `docs/DECISIONS.md` that the public server is for demos only. |
| Backend | **Supabase**: Postgres + **PostGIS**, Auth, Storage, Row Level Security, `pg_cron`, Realtime | Real accounts, real data, per-role and per-ward security. |
| PWA | **Serwist** (`@serwist/next`) | Installable app, offline shell, offline report queue. |
| Push | Web Push with VAPID (`web-push` in a Next.js route handler) | Alerts for saved routes and "your report was fixed". |
| Local storage | IndexedDB via `idb-keyval` | Offline report queue, cached hazards near the rider. |
| Bottom sheets | **Vaul** | Google-Maps-style draggable sheets on phones. |
| Data fetching | **TanStack Query** | Caching, optimistic updates. |
| Tables | **TanStack Table** | Government queues. |
| Charts | BoardUI free charts (Recharts based), otherwise Recharts directly | Government analytics. |
| Forms | React Hook Form + Zod | Validation shared with the server. |
| i18n | `next-intl`, English + **ಕನ್ನಡ (Kannada)** | Bengaluru riders. Voice alerts use a Kannada voice when the device has one, otherwise English. |
| Tests | **Vitest** (units), **Playwright** (end to end, with phone/tablet/desktop device profiles and mocked geolocation), **axe-core** (accessibility), **Lighthouse** | See section 12. |
| Hardware firmware | Arduino-ESP32 + NimBLE-Arduino + Adafruit DRV2605 library, in `hardware/helmet-module/` | Marked untested until hardware exists. |

Package manager: npm. Node LTS.

### 4.1 Map provider layer (so Google Maps can be added later)

No screen may import MapLibre, Photon, Nominatim or OSRM directly. Everything goes through `lib/geo/` with these interfaces:

```ts
// lib/geo/types.ts
export interface LatLng { lat: number; lng: number }
export interface Place { id: string; name: string; address: string; location: LatLng; kind?: string }
export interface RouteStep { instruction: string; distanceM: number; maneuver: string; location: LatLng }
export interface Route { id: string; geometry: LatLng[]; distanceM: number; durationS: number; steps: RouteStep[] }

export interface GeocodingProvider {
  search(query: string, opts: { near?: LatLng; bbox?: [number, number, number, number]; limit?: number; signal?: AbortSignal }): Promise<Place[]>;
  reverse(point: LatLng, opts?: { signal?: AbortSignal }): Promise<Place | null>;
}
export interface RoutingProvider {
  route(from: LatLng, to: LatLng, opts?: { alternatives?: boolean; signal?: AbortSignal }): Promise<Route[]>;
}
```

- `lib/geo/providers/osm/` holds the free implementations (Photon, Nominatim, OSRM). `lib/geo/providers/google/` holds an empty stub with the same interfaces and a README saying what to fill in when Google Maps Platform credits arrive (Places, Geocoding, Routes APIs, and a Google basemap through `@vis.gl/react-google-maps`).
- The map view is wrapped in one `<RoadMap />` component (`components/map/RoadMap.tsx`) that takes plain props (center, zoom, bearing, pitch, hazards, routes, selected id, callbacks). Pins, clusters, route lines and the location dot are drawn through this component only.
- Switch providers with env vars: `NEXT_PUBLIC_MAP_PROVIDER=osm` (default), `NEXT_PUBLIC_GEOCODER=photon`, `NEXT_PUBLIC_ROUTER=osrm`. Only `osm` is built now. No paid keys anywhere.
- Hazard matching (on-route, ahead-of-rider) works on plain coordinates and never depends on a provider.

---

## 5. Where the owner's design sources fit

The owner shared four libraries as a **quality bar and a component source**. Do not copy any site's look. Use only free, MIT-licensed parts unless the owner says they bought a Pro plan. Do not create accounts, add MCP servers or buy plans; those are **OWNER STEPS**.

| Source | What it is | Free part | Use it for | How |
|---|---|---|---|---|
| **uiarc.dev (Arc)** | Animated React components for shadcn | ~124 free components, 15 free blocks | Report category **radio cards**, **elastic slider** (alert distance setting), **tabs**, **dialog**, **toast stack** (report sent, alert received), **morph select**, **command palette** for the government portal (⌘K: jump to hazard, ward, officer) | `npx shadcn@latest add @uiarc/<component>` or copy source from the component page, following the site's install docs |
| **boardui.com (BoardUI)** | React 19 + Tailwind v4 + React Aria dashboard system | Starter tier, MIT on GitHub | Government **data table / data grid**, **line / area / heatmap / funnel** charts, date picker, file upload, sidebar, theme toggle | `npx boardui@latest add <component>` (check the site's docs for the exact command) |
| **affectui.com (affectUI)** | React components, each a single `.tsx` with no dependencies | 75 free MIT items | **Number ticker** (landing stats on demo data, clearly labelled), **text reveal** for the landing headline, the **voice orb** idea for the Ride Mode "speaking" state | Copy the single file or use its shadcn CLI path |
| **horizonx.so (HorizonX)** | Paid subscription: shaders, textures, mockups, templates | No free tier (from $24.99/month) | Quality reference only. Do **not** use paid files. Build our own hero shader and device mockups instead (see section 7, Landing). If the owner later subscribes, its shaders/mockups can replace ours. | none |

Every component you bring in must be restyled to RoadSense tokens so the app looks like one product, not a collage.

---

## 6. Design system

**Feeling:** calm, confident, civic, fast. A tool you trust at 8 AM in the rain on Old Airport Road. Not a crypto dashboard. No purple gradients, no glassmorphism everywhere, no emoji as icons, no stock photos of smiling people, no fake 3D blobs.

**Color tokens** (light and dark versions of each; both modes must be excellent; default follows the system setting):
- `navy` #142536 (brand, text in light mode, surfaces in dark mode)
- `orange` #F28C28 (brand accent, primary action, "road" line). Do not use orange for danger.
- Severity scale (separate from brand): critical red, high amber, moderate yellow, stale grey with a dashed outline, fixed green. Check all of them for WCAG AA contrast on both map styles.
- Neutrals: tuned slate greys, warm off-white `#F8FAFC` background in light mode.

**Type:** Geist Sans for UI, Geist Mono for numbers, distances, IDs and timestamps (tabular figures). Kannada falls back to Noto Sans Kannada.

**Map markers:** design a custom SVG pin set: one simple glyph per hazard category inside a severity-colored pin. Stale hazards show a dashed ring. Clusters show a count bubble with the worst severity as its color. Selected pin lifts and pulses once.

**Touch targets:** at least 48 px in the app, at least 72 px in Ride Mode.

**Motion:** sheets snap with springs, pins drop in, numbers tick; nothing loops forever except the "speaking" state in Ride Mode. Everything honors reduced motion.

**Write `docs/DESIGN-SYSTEM.md`** with tokens, type scale, spacing scale (4 px base), radius, elevation, marker set and motion rules before building screens.

---

## 7. Information architecture and screens

### 7.0 Sign-in first: accounts and login

**Rule:** whoever opens RoadSense (website or installed app) lands on the welcome + sign-in screen. Every app route needs a signed-in account. Next.js middleware checks the Supabase session on every request and sends anyone without one to `/` with a `next=` return path. The only routes open without signing in: `/` (welcome + sign-in), `/auth/*` (callbacks, invite acceptance), `/privacy`, `/terms`, and the PWA files (manifest, icons, service worker).

**Sign-in methods (all free on Supabase's free plan):**
| Who | How they sign in | Why |
|---|---|---|
| Riders | **Email one-time code** (6 digits, typed in the app) and **Continue with Google** | A typed code works inside an installed PWA (magic links often open in a different browser and lose the session). Google is one tap for most Android users. No passwords to forget or leak. **Phone SMS OTP is not used now**: SMS costs money per message; add it later through Supabase's phone provider if there's budget. |
| Government officers and field engineers | **Invite only.** The platform admin (or a division head) invites them by email with a role and jurisdiction. They accept the invite, then sign in with the email code. They must also set up an **authenticator app (TOTP) second step**, using Supabase Auth MFA, before the government portal opens. | Officers see every report in their wards and can change public status, so their accounts need more protection. No one can sign up into a government role. |
| Platform admin | Same as officers: invited email + required authenticator app. The first admin is created by a seed script with an email the owner provides. | Highest power account. |

**Flows to build:**
1. **Welcome screen (`/`)**: left half (top on phones) carries the brand story: logo, "Know the road before it surprises you.", a live map preview of Bengaluru with demo hazards, and three short points (Report, Get warned, See it fixed). Right half (bottom sheet on phones): sign-in card with "Continue with Google" and "Email me a code". Below the fold, the landing story from 7.1 so judges and new riders understand the product before signing in. An "Install the app" button appears when the browser offers PWA install (and an iPhone "Add to Home Screen" hint on Safari).
2. **Email code**: enter email → 6-digit code screen with auto-advance boxes, paste support, resend after 30 s, clear errors ("That code expired. We sent a new one."). Rate-limit resends.
3. **First-time onboarding** (riders, 3 short steps, skippable after step 1): your name → your home area (search or "use my location") and language (English / ಕನ್ನಡ) → a permissions primer that explains location, camera, notifications and motion **before** the browser asks, then asks only when the feature is first used.
4. **Role routing after sign-in**: riders go to `/app`; officers and field engineers go to `/gov` (after MFA); platform admins to `/admin`. A person who is both a rider and an officer gets a small switcher in the profile menu.
5. **Officer invite**: `/auth/invite?token=…` shows who invited them, their designation and wards, then email code → authenticator setup (QR + backup codes) → `/gov`.
6. **Sessions**: stay signed in on the device (Supabase refresh tokens); sign out everywhere from settings; officers' sessions expire after 12 h of inactivity.
7. **Account deletion and data download** in settings (riders). Deleting an account keeps hazard reports anonymous ("A rider") so the map stays useful.
8. **Demo access** (only when `NEXT_PUBLIC_DEMO_MODE=true`): a small "Try the demo" link on the welcome screen opens `/demo`, with buttons to sign in as a demo rider, ward engineer, division head or commissioner (seeded accounts, demo data only, MFA skipped for demo accounts only, a "Demo" ribbon always visible). This is for judges; it is switched off in production.

**Email delivery:** Supabase's built-in email sender only allows a few emails per hour, which is fine for building and testing. Before real users, the owner connects a free email sender (for example Resend) as custom SMTP in Supabase (**OWNER STEP**). Brand the email template with the logo and the 6-digit code shown large.

### 7.1 Pages inside the app that tell the story (signed in)
| Route | Screen |
|---|---|
| `/` | Welcome + sign-in (public, see 7.0), with the landing story below the fold |
| `/city` | City scorecard: the five corporations and demo wards, open hazards, median time to fix, SLA met %. All demo-labelled. |
| `/city/[wardSlug]` | Ward profile: ward name, corporation, officer in charge (demo designation and office contact), open hazards on a small map, fix times |
| `/helmet` | The helmet module: how it works, what it is (prototype), simulator demo |
| `/how-it-works`, `/safety` | Short, plain pages (signed in) |
| `/privacy`, `/terms` | Public |
| `/demo` | See 7.0 step 8 |

**Landing story on the welcome page (original, not a template):**
- Hero: the logo, the line "Know the road before it surprises you.", the sign-in card as the main action. Beside it (below on phones), a live MapLibre view of Bengaluru with demo hazards dropping in along Outer Ring Road, framed in a phone mockup you build in CSS/SVG.
- Background: our own WebGL shader (write it, keep it light, under 4 KB): a slow, subtle wet-asphalt texture with rain streaks in navy, with a thin orange road line that draws itself. Falls back to a static gradient image when WebGL or reduced motion is off. Pause it when off screen.
- A scroll story: one rider's commute from Ramamurthy Nagar to Koramangala in four scenes: report (photo + GPS), community confirms, the next rider is warned (voice line shown as a caption, helmet buzz shown in the simulator), the ward engineer fixes it and the rider confirms. Each scene uses real app UI, not illustrations of fake UI.
- "Three ways to be warned": phone voice, helmet module (prototype label), car speakers.
- "For city teams": the ward queue and SLA board, with the demo label.
- Honest "Where we are" strip: web app live, helmet module in development, no official city integration yet.
- Footer: logo, links, GitHub repo link `https://github.com/Kushh-Santhosh/Roadsense`, OSM attribution.

### 7.2 Rider app (signed in; phone-first, works great on tablet and desktop)
Layout: on phones, a full-screen map with a floating search bar on top, a bottom tab bar (**Map, Ride, Report, Alerts, Me**) and draggable bottom sheets. On tablet and desktop, the map stays full-height with a left side panel instead of sheets.

| Route | Screen and must-haves |
|---|---|
| `/app` (Map) | Google-Maps-like home. Blue "you are here" dot with accuracy circle and heading cone. Search bar (places, areas, landmarks; recent searches). Floating buttons: recenter, layers (light/dark/satellite-free alternative, hazard filters), and a large orange **Report** button. Tapping a hazard opens a sheet: photo, category, severity, status chip, freshness ("Confirmed 2 h ago"), distance, "Still there" / "It's gone" buttons, report count, the ward and its officer, and the trust timeline. Hazards load by map bounds (viewport query), clustered. Realtime: new hazards appear without refresh. |
| `/app/route` | Directions: from (default current location) and to; OSRM alternatives drawn on the map; each route shows a chip like "3 hazards on route, 1 critical". RoadSense highlights the route with the fewest active critical/high hazards as **"Smoother route"** (it is a suggestion; say so). "Start ride" starts Ride Mode on that route. "Save route" for commute alerts. |
| `/app/ride` | **Ride Mode** (section 8). |
| `/app/report` | **Report flow** (section 9). |
| `/app/alerts` | Alert history (spoken and received), saved-route alerts, "your report was fixed" notices. |
| `/app/reports` | My reports: each card shows a progress bar from Reported → Confirmed → Assigned → Fixed → You confirmed. Post-ride bump candidates to review appear here too. |
| `/app/me` | Profile: name, home area, trust level (earned by confirmed reports), contribution count, saved places (Home, Work), language, theme. |
| `/app/devices` | **Helmet and car** (section 10): pair helmet module, simulator, test buttons, battery; car audio setup and test. |
| `/app/settings` | Alert distance (elastic slider, 100–500 m), voice on/off, voice language, vibration on/off, which hazard types to be warned about, quiet hours for push, data and privacy (download my data, delete my account). |

### 7.3 Government portal (`/gov`, invite-only, desktop and tablet first, fully usable on phones)
Design a calm operations console: left sidebar (collapsible), top bar with the officer's name, designation and **jurisdiction switcher** (only the wards they hold), ⌘K command palette, demo label in the header.

**Roles and scope (realistic for Bengaluru; all names are configurable data, all seeded people are fictional):**
| Role key | Shown as | Scope | Can do |
|---|---|---|---|
| `ward_engineer` | Assistant Engineer, Ward Roads (in charge of the ward) | One or more wards | See and act on every hazard in their wards; verify, merge duplicates, reject with reason, create work orders, assign field teams, mark repaired with proof |
| `division_head` | Executive Engineer, Division | All wards in a division | Everything a ward engineer can, plus reassign, handle escalations, change SLA due dates with a reason |
| `corporation_admin` | Commissioner's office / Chief Engineer, Corporation | One city corporation | Read everything in the corporation, analytics, exports, receive escalations; cannot edit rider data |
| `field_engineer` | Field team / Contractor | Work orders assigned to them | See their work orders, navigate there, upload before/after photos (must be within 50 m of the hazard), add notes, submit "Repair done" |
| `platform_admin` | RoadSense admin | Everything | Manage corporations, divisions, wards, officers, invites, SLA policies, demo data reset |

Seed the five real city corporations under the Greater Bengaluru Authority: **Bengaluru Central, North, South, East and West City Corporations** (369 wards in total across them). For the demo, seed about 12 wards with approximate boundary polygons around real areas (for example Indiranagar, Koramangala, HSR Layout, Whitefield, Marathahalli, Ramamurthy Nagar, Hebbal, Yelahanka, Malleshwaram, Jayanagar, Basavanagudi, Rajajinagar), each assigned to a corporation and a division. Mark ward boundaries and corporation assignments as **approximate demo data**. Write an importer script `scripts/import-wards.ts` that can load an official ward GeoJSON later (OpenCity's "GBA Wards Delimitation 2025" dataset is the place to check; use it only if its files and license allow; otherwise keep the demo polygons).

| Route | Screen and must-haves |
|---|---|
| `/gov` | Overview for my jurisdiction: open hazards by severity, SLA due today, overdue, fixed this week, median time to fix, a small map, "Needs your action" list. |
| `/gov/queue` | The **report queue**: table with filters (status, severity, category, ward, age, SLA state), saved views ("New today", "Overdue", "Waterlogging"), bulk actions (verify, merge, assign). Row click opens a side panel, not a new page. Keyboard shortcuts (J/K to move, V verify, A assign, M merge). |
| `/gov/map` | Jurisdiction map: ward boundaries, hazards, a heatmap layer, and work-order pins; lasso to select hazards and bulk-assign. |
| `/gov/hazards/[id]` | Hazard case file: all reports and photos, confirmations, trust timeline, duplicates nearby, work orders, SLA clock, internal notes, actions. |
| `/gov/work-orders` | Kanban board: New → Assigned → In progress → Repair done (awaiting rider confirmation) → Closed / Reopened. |
| `/gov/field` | Field engineer's phone view: today's jobs as cards, "Navigate" (opens our route view), camera upload for before/after with GPS check, "Repair done". |
| `/gov/analytics` | Charts: reports over time, time to fix by ward, SLA met %, category mix, hotspot roads, stale hazards needing reconfirmation. Export CSV and PDF report for a date range. |
| `/gov/team` | Officers and field teams in my scope, their open work. Division heads and above can invite (invites go through the platform admin rules). |
| `/gov/profile` | The officer's profile: name, designation, office, wards in charge, contact shown to the public (only if they allow it). |
| `/gov/settings` | SLA policy view (editable by division heads and above), notification preferences. |
| `/admin` | Platform admin: corporations, divisions, wards (upload GeoJSON), officers and invites, SLA policies, demo data reset, audit log. |

**SLA (demo defaults, editable per corporation, labelled as demo):** critical (open drain, missing manhole cover, deep pothole on an arterial road): respond 4 h, fix 48 h. High: respond 24 h, fix 72 h. Moderate: respond 48 h, fix 7 days. Waterlogging: respond 4 h (it is a drainage and safety issue, routed to the same ward queue with a "drainage" tag). When a fix deadline passes, the work order escalates to the division head automatically and shows as overdue.

---

## 8. Ride Mode (the heart of the rider app)

1. Rider picks a destination (or rides without one). Tapping **Start ride** requests location permission (with a one-line explanation screen first), turns on Screen Wake Lock, and switches to a heading-up 3D-tilted map that follows the rider.
2. The screen shows only: next turn (if routing), current road name, speed, the next hazard ahead with distance, and a huge **End ride** button. High contrast. Night palette after sunset or when the system is dark.
3. **Warning logic** (write it as pure, unit-tested functions in `lib/warning-engine/`):
   - Candidate hazards: active statuses only (not stale-and-unconfirmed beyond 30 days, not resolved), within 1.5 km, refreshed from the server every 60 s and on significant movement; cached in IndexedDB for weak networks.
   - **Ahead check:** if on a route, the hazard must lie within 25 m of the route polyline and ahead along it. Without a route, the bearing from rider to hazard must be within ±35° of the rider's heading (from GPS course; smooth it over the last 5 fixes; ignore heading below 8 km/h).
   - **Lead distance:** `max(120 m, speed_m_s × 10 s)`, capped by the user's alert distance setting (default 300 m). A second, shorter "now" cue at 60 m for critical hazards.
   - **Dedupe:** each hazard warned once per ride; a 20 s global cooldown between warnings; if two hazards are within 80 m of each other, merge into one message ("Two hazards ahead, 200 metres").
   - Treat GPS accuracy worse than 40 m as uncertain: warn with "about" wording, never with false precision.
   - **Output channels, in parallel:** short chime (Web Audio) then speech (Web Speech API, `en-IN` or `kn-IN`), phone vibration where supported, and a BLE message to the helmet module if paired (section 10).
   - Messages are calm and short: "Pothole ahead, 200 metres." / "Waterlogged road ahead. Surface may be uneven." / "Open drain ahead on the left side reported" only if the report says which side.
4. **No interaction while moving.** Above 10 km/h, everything except End ride and mute is disabled.
5. **Bump candidates:** the accelerometer (DeviceMotion, with the iOS permission prompt) records sharp vertical spikes with GPS and speed. They are never shown during the ride. After **End ride**, a summary sheet shows the ride, warnings given, and "We felt 3 sharp bumps. Want to report any?" Each candidate can become a report (photo optional, marked "sensor candidate") or be dismissed.
6. **Demo drive (for judges and desktop testing):** a "Simulate ride" toggle in Ride Mode that replays a GPS track along a real Bengaluru route at a chosen speed (1x, 2x, 5x) so warnings, voice, vibration and the helmet simulator can be shown at a desk. Clearly labelled "Simulated location".
7. Honest limitation shown in settings: a web app needs the screen on for warnings; background warnings come with the future native app.

---

## 9. Report flow (at most 3 taps when stopped)

1. Tap the orange **Report** button. If moving above 10 km/h: "Pull over first. Reporting is only for when you're stopped." with an "I'm a passenger or walking" override (remembered for 30 minutes).
2. The camera opens straight away (`<input type="file" accept="image/*" capture="environment">`, plus a gallery option). Meanwhile GPS is captured at high accuracy. A small map shows the pin with its accuracy circle; if accuracy is worse than 30 m, show "Hold on, finding your exact spot…" for up to 8 s, then let the rider drag the pin.
3. Pick the category from **6 big icon tiles** (Pothole, Waterlogged, Open drain, Manhole, Debris / construction, Uneven road) plus "More" (cracks, fallen tree, damaged edge, other). Optional: severity (pre-filled from the category), one-line note, "which side of the road".
4. **Send.** Optimistic success with the toast "Reported. Riders near you will be warned." and a progress bar for the report.

Behind the scenes:
- The photo is resized to max 1600 px, re-encoded to WebP or JPEG through a canvas (this removes EXIF metadata, including the phone's own GPS and device details), and uploaded to Supabase Storage.
- Reverse geocoding fills the address and landmark. The database assigns the ward and corporation from the point.
- **Duplicate merge:** if an active hazard of the same category is within 25 m (40 m for waterlogging), the report attaches to it as a confirmation instead of creating a new hazard, and the rider is told "Someone already reported this. We added your confirmation."
- **Offline:** if there is no network, the report is saved in IndexedDB and sent automatically when back online, with a visible "Waiting to send" state.
- Rate limit: at most 15 reports per rider per day; repeated reports at one spot are flagged for review.

---

## 10. Connected devices: helmet module and car

### 10.1 Helmet module (prototype hardware)
**Concept (already decided):** a removable clip-on module, no drilling or cutting of the helmet shell or liner. Inside: ESP32-C3 (BLE), DRV2605L haptic driver, one or two coin vibration motors, a small buzzer, LiPo battery with charging, an LED. The phone does GPS, internet and hazard matching; the module only receives short alerts.

**Web app side (`lib/ble/` + `/app/devices`):**
- "Pair helmet module" button → `navigator.bluetooth.requestDevice({ filters: [{ services: [RS_SERVICE_UUID] }], optionalServices: ['battery_service', 'device_information'] })`. Must be triggered by a tap. Show name, battery, firmware version, signal state; auto-reconnect when the connection drops (exponential backoff, max 5 tries, then a quiet banner).
- Feature-detect Web Bluetooth. It works in Chrome and Edge on Android, macOS, Windows and ChromeOS. It does **not** work in Safari or on iPhone/iPad. On those, explain this in plain words and offer the simulator; note that the future native app will support iPhone.
- **Virtual helmet simulator:** an on-screen helmet module (designed SVG, not clip art) that receives exactly the same encoded bytes through the same code path, decodes them with the firmware's decoding rules, and shows the vibration pattern (animated rings + short sound). Used on `/helmet`, `/app/devices` and in Simulate ride.
- Test buttons: "Test buzz", "Test critical alert", intensity slider (writes CONFIG).

**BLE protocol v1** (write it in `docs/HELMET-PROTOCOL.md`, implement encoder/decoder in TypeScript with unit tests, mirror it in firmware):
- Primary service UUID: `7a1e0001-5c3b-4d1e-9b2a-52d0ad5e0001` (custom 128-bit). Also expose standard Battery Service `0x180F` and Device Information `0x180A`.
- Characteristic **ALERT** `7a1e0002-5c3b-4d1e-9b2a-52d0ad5e0001`: write without response, 8 bytes:
  | Byte | Field | Values |
  |---|---|---|
  | 0 | protocol version | `1` |
  | 1 | message type | `0x01` hazard ahead, `0x02` clear, `0x03` test, `0x04` ride start, `0x05` ride end |
  | 2 | hazard category | `1` pothole, `2` waterlogged, `3` open drain, `4` manhole, `5` debris/construction, `6` uneven road, `7` cracks, `8` fallen tree, `9` damaged edge, `15` other |
  | 3 | severity | `1` moderate, `2` high, `3` critical |
  | 4–5 | distance in metres | uint16, little-endian |
  | 6 | pattern id | see below |
  | 7 | sequence number | uint8, wraps |
- Characteristic **STATUS** `7a1e0003-…`: notify, 5 bytes: battery %, firmware major, firmware minor, last sequence received, flags (bit0 charging, bit1 buzzer enabled).
- Characteristic **CONFIG** `7a1e0004-…`: read/write, 3 bytes: vibration intensity 0–100, buzzer on/off, quiet mode on/off.
- **Haptic patterns** (each under 1.2 s, distinct by rhythm so they can be felt through a helmet):
  | id | Meaning | Feel | DRV2605L effect suggestion |
  |---|---|---|---|
  | 1 | Moderate hazard ahead | one long buzz | Buzz 100% |
  | 2 | High hazard ahead | two buzzes | Strong buzz ×2 |
  | 3 | Critical hazard / very close | three strong pulses + short beep | Pulsing strong ×3 + buzzer |
  | 4 | Test | short rising chime + click | Strong click |
  | 5 | Connected / ride started | one soft click | Soft click |
  Confirm effect numbers against the DRV2605L datasheet effect table in firmware comments.

**Firmware (`hardware/helmet-module/`)**: an Arduino-ESP32 sketch using NimBLE-Arduino and the Adafruit DRV2605 library that advertises as `RoadSense Helmet`, implements the service above, plays patterns, reports battery, and sleeps when idle. Include a wiring table (pins as constants at the top), a bill of materials, a safety note (removable mount only, no modification of the helmet shell or liner, never cover the rider's ears with sound), and a big **"UNTESTED: no hardware yet"** banner in the README. It must compile (use `arduino-cli compile` if available; if not, say so in the README instead of claiming it compiles).

### 10.2 Car alerts
- No hardware. `/app/devices` has a **Car speakers** card: "Pair your phone with your car's Bluetooth as you normally do. RoadSense's spoken warnings will play through the car speakers." Plus a **Test car speakers** button that plays the chime and a sample warning.
- Optional **Car layout** in Ride Mode: even larger text, voice-first, the same warning engine.
- Settings: voice volume boost (Web Audio gain), "chime before voice" on/off.
- Honest note: deeper car display integration is future work.

### 10.3 Website and app: PWA now, native wrapper later

**Now (this build): one Next.js codebase, two ways to use it.**
- **Website:** works in any modern browser on phone, tablet and desktop.
- **Installed app (PWA):** a complete web app manifest (name "RoadSense", short name "RoadSense", theme navy, background off-white, `display: standalone`, portrait-friendly but not locked, icons and maskable icons from the logo, iOS splash screens), a service worker (Serwist) that caches the app shell and recent map tiles near the rider, an in-app **Install** button when the browser allows it, and an iPhone "Share → Add to Home Screen" hint in Safari. Opening the installed app goes straight to sign-in, or to the map if already signed in.

**What the web can and cannot do (be honest in the app and in `docs/DECISIONS.md`):**
| Feature | Android Chrome (PWA) | iPhone Safari (PWA) | Desktop Chrome/Edge |
|---|---|---|---|
| GPS while the screen is on | Yes | Yes | Yes (less accurate) |
| GPS with the screen off / app in background | No | No | n/a |
| Camera for reports | Yes | Yes | Webcam or file |
| Voice warnings (speech) | Yes | Yes | Yes |
| Phone vibration | Yes | No (iOS has no web vibration) | n/a |
| Web Bluetooth (helmet module) | Yes | **No** | Yes |
| Push notifications | Yes | Yes, only after installing to Home Screen (iOS 16.4+) | Yes |

**Later (separate phase after this build, only when the owner asks): native wrapper with Capacitor.** The same web code wrapped as an Android app (and later iPhone):
- Background location during a ride (Android foreground service with a visible "RoadSense ride active" notification), so warnings keep working with the screen off.
- Native Bluetooth LE (`@capacitor-community/bluetooth-le`) so the helmet module also works on iPhone.
- Native push and reliable vibration.
- Play Store / App Store listing (developer accounts cost money: **OWNER STEP**).
Prepare for it now by keeping device features behind small interfaces in `lib/device/` (location, motion, ble, speech, vibration, push), each with a web implementation today, so a Capacitor implementation can be added without touching screens.

---

## 11. Data model, security and jobs (Supabase)

Write migrations in `supabase/migrations/` (one per logical change, never edit an applied migration). Enable `postgis`, `pg_cron`, `pgcrypto`.

**Tables (all with `created_at`, `updated_at`, and `is_demo boolean default false` where data can be seeded):**
- `profiles` (id = auth user id, display_name, home_area, language, theme, trust_level, reports_count, confirmations_count, platform_role `rider|platform_admin`)
- `corporations` (id, name, short_code, is_demo)
- `divisions` (id, corporation_id, name)
- `wards` (id, division_id, corporation_id, ward_number, name, slug, `boundary geography(MultiPolygon, 4326)`, is_demo)
- `officers` (id = auth user id, designation, office_address, public_contact, show_contact_publicly)
- `officer_jurisdictions` (officer_id, role `ward_engineer|division_head|corporation_admin|field_engineer`, ward_id | division_id | corporation_id, active)
- `hazards` (id, category, severity, `location geography(Point, 4326)`, address, landmark, side_of_road, ward_id, corporation_id, trust_status (the 8 stages), primary_photo_path, first_reported_at, last_confirmed_at, stale_at, reports_count, still_there_count, gone_count, is_demo)
- `hazard_reports` (id, hazard_id, reporter_id, location, accuracy_m, category, severity, note, photo_path, source `rider|sensor_candidate|officer`, client_report_id for offline dedupe)
- `hazard_confirmations` (hazard_id, user_id, vote `still_there|gone|duplicate|wrong`, photo_path, unique per user per hazard per 6 h)
- `hazard_events` (audit trail: hazard_id, actor_id, actor_role, event, from_status, to_status, details jsonb). Insert-only.
- `work_orders` (id, hazard_id, ward_id, status `new|assigned|in_progress|repair_done|closed|reopened|rejected`, assigned_to, created_by, priority, respond_due_at, fix_due_at, escalated boolean, notes)
- `work_order_media` (work_order_id, kind `before|after`, photo_path, location, taken_at, within_50m boolean)
- `sla_policies` (corporation_id, severity, category nullable, respond_hours, fix_hours, is_demo)
- `ride_sessions` (user_id, started_at, ended_at, distance_m, warnings_count)
- `sensor_candidates` (user_id, ride_id, location, peak_g, speed_kmh, status `pending|reported|dismissed`)
- `saved_places`, `saved_routes` (user_id, name, geometry)
- `notifications`, `push_subscriptions`, `paired_devices` (user_id, device_name, firmware, last_seen)

**Trust status vs. work order status are separate.** Trust status describes what riders know about the road; work order status describes what the city is doing. `RESOLUTION_SUBMITTED` is set when a work order reaches `repair_done`; `CONFIRMED_RESOLVED` only after 2 riders (or 1 rider with trust level ≥ 3) vote "gone / fixed" at the spot, or after an officer's after-photo plus 72 h with no "still there" votes. A "still there" vote after a repair reopens the work order automatically.

**Database functions (security definer, tested):**
- `submit_report(...)`: validates, assigns ward by `ST_Covers(ward.boundary, point)`, merges duplicates (25 m / 40 m waterlogging), updates counters, logs events, returns the hazard and whether it merged.
- `confirm_hazard(hazard_id, vote, photo?)`, `hazards_in_view(bbox, filters)`, `hazards_near(point, radius, heading?)`, `hazards_on_route(linestring, buffer_m)`.
- `my_jurisdiction_ward_ids()`: the wards the current officer can act on (through ward, division or corporation scope).
- `gov_transition_work_order(...)`, `gov_verify_hazard`, `gov_merge_hazards`, `gov_reject_hazard(reason)`: each checks role and scope and writes `hazard_events`.

**Row Level Security (on every table, no exceptions):**
- Not signed in (anon): no table access at all. The welcome-page map preview calls one function, `public_demo_preview()`, that returns only `is_demo` hazards with category, severity and a rounded location. Signed-in users see hazard fields, never other riders' identities (reporters show as "A rider").
- Riders read and write only their own reports, votes, rides, places, devices, notifications.
- Officers read and act only on hazards and work orders whose `ward_id` is in `my_jurisdiction_ward_ids()`. Corporation admins are read-only.
- Field engineers see only work orders assigned to them and the hazards behind them.
- Platform admins can do everything; government accounts are created only by invite (no self sign-up into a government role, ever).
- Storage: `report-photos` bucket: upload only to your own folder; hazard photos readable by signed-in users through short-lived signed URLs; `work-order-photos` readable by officers in scope only.
- Write RLS tests (pgTAP or SQL tests run through the Supabase CLI) that prove a ward engineer from Koramangala cannot see or change a Whitefield work order, a rider cannot change someone else's report, anon cannot read any table, and no signed-in rider can read another rider's identity or email.

**Scheduled jobs (`pg_cron`):**
- Every 15 min: freshness. Waterlogged hazards with no confirmation for 24 h, and structural hazards with none for 7 days, become `STALE_NEEDS_RECONFIRMATION` (history kept, never "fixed").
- Every 15 min: SLA check. Overdue work orders escalate to the division head and notify them.
- Nightly: recompute ward scorecards (materialized view) for `/city`.

**Seed (`supabase/seed.sql` + `scripts/seed-demo.ts`, all `is_demo = true`):** the 5 corporations, ~6 divisions, ~12 demo wards with approximate polygons, ~70 hazards spread over real roads (Outer Ring Road, Old Airport Road, Hosur Road, Bellary Road, Sarjapur Road, Old Madras Road near Ramamurthy Nagar, Bannerghatta Road, Tumkur Road, Whitefield Main Road, 100 Feet Road Indiranagar) across all statuses and categories, ~25 work orders in all states (some overdue), demo officers with fictional names for each role, three demo riders with fictional names. No real people's names. Demo hazard photos: use simple category illustrations you design, labelled "Demo, no photo", never AI images pretending to be real roads.

---

## 12. Quality gates and testing

For every phase, write a Gravitas task contract first and finish with evidence.

- **Unit (Vitest):** warning engine (ahead check, lead distance, dedupe, cooldown, merge), BLE encoder/decoder (byte-exact), freshness and SLA rules, duplicate-merge distance logic, photo pipeline (EXIF removed).
- **Database:** RLS tests and function tests as listed in section 11.
- **End to end (Playwright):** device profiles iPhone 13 (390x844), Pixel 7, iPad (768x1024 and 1024x1366), desktop 1440x900; light and dark. Mock geolocation and camera. Journeys:
  1. Rider signs in → map loads near the mocked location → searches "Koramangala" → gets routes with hazard chips → starts Simulate ride → hears/sees warnings (assert speech calls and the helmet simulator pattern) → ends ride → reviews a bump candidate.
  2. Rider reports a pothole (photo + GPS) → it appears on another rider's map in realtime → a second rider reporting within 25 m merges.
  3. Ward engineer (Koramangala demo) sees the report in the queue → verifies → creates a work order → assigns a field engineer → field engineer uploads before/after (GPS within 50 m) → repair done → two riders confirm → hazard becomes Confirmed resolved and the rider gets a "fixed" notification.
  4. Overdue work order escalates to the division head.
  5. Koramangala engineer cannot open a Whitefield hazard URL (gets a clean "not in your wards" page, not a crash).
  6. Offline report queues and sends when back online.
- **Click audit:** a Playwright script that visits every route for every role and clicks every button, link and menu item, failing on any console error, failed network request, or element that does nothing.
- **Visual review:** screenshots of every page at all four sizes in both themes, saved to `docs/screenshots/`. Look at every one yourself and fix spacing, overlap, clipping and anything that looks generic or AI-made.
- **Accessibility:** axe-core with zero serious/critical issues; full keyboard use of the government portal; screen-reader labels on map controls and pins; focus states visible.
- **Performance:** Lighthouse mobile on `/`, `/app`, `/gov`: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 (welcome page). Map first paint under 2.5 s on a mid-range phone profile. Initial JS for `/` under 200 KB gzipped (map loads lazily).
- **PWA:** installable on Android Chrome, desktop Chrome/Edge and iOS Safari (Add to Home Screen), opens straight to sign-in or the map when signed in, offline shell works, icons and splash use the logo.
- **Auth:** every protected route redirects to `/` when signed out (test each one); email code, Google, invite + MFA, role routing, sign out everywhere, account deletion all tested.
- **Security self-check:** try to break it yourself: change IDs in URLs, call RPCs as the wrong role, upload a huge or non-image file, inject HTML in notes. Fix everything you find.
- `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` all green before any phase is called done.

---

## 13. Build phases (write the plan first, then build phase by phase)

Before Phase 1, write `docs/PLAN.md`: the phases below broken into tasks, each with its verification step. Keep `docs/PROGRESS.md` updated after every task (what's done, what's next), so if you stop for any reason you continue exactly where you stopped and never redo finished work.

| Phase | Build | Gate (evidence required) |
|---|---|---|
| **0** | Clone, tag, branch, audit, cleanup (section 3) | `docs/OLD-REPO-AUDIT.md`; old app removed; logo files kept and unchanged (diff the SVG paths) |
| **1** | Next.js scaffold, Tailwind v4, tokens, fonts, `<Logo />`, design system doc, app shells (welcome, rider, gov, admin) with responsive navigation, theme switch, i18n setup, PWA basics (manifest, icons, install prompt) | Shell screenshots at 4 sizes × 2 themes; Lighthouse on the empty shell; app installs on desktop Chrome |
| **2** | Supabase: migrations, RLS, functions, jobs, storage buckets, seed. **OWNER STEPS 1 and 3** happen here (see section 14). | All database tests pass; seed visible |
| **2b** | Sign-in first (section 7.0): middleware gate, welcome + sign-in screen, email code, Google button, onboarding, role routing, officer invites with authenticator MFA, sign out everywhere, `/demo` | Every protected route redirects when signed out; each role lands correctly; MFA required for officers; screenshots of every auth screen at 4 sizes × 2 themes |
| **3** | Map engine through the provider layer (4.1): MapLibre + OpenFreeMap, Photon/Nominatim search, OSRM adapter, Google stub, light/dark styles, location dot, search, clustering, custom pins, hazard sheet, viewport loading, realtime | Map works on phone/tablet/desktop; 60 fps panning on desktop; screenshots |
| **4** | Report flow + offline queue + duplicate merge + confirmations | E2E journey 2 green |
| **5** | Directions, hazard-aware route chips, Smoother route, saved routes | Route screenshots; unit tests |
| **6** | Ride Mode, warning engine, voice (EN + Kannada fallback), vibration, bump candidates, Simulate ride | E2E journey 1 green; warning engine tests |
| **7** | Devices: Web Bluetooth helmet pairing, protocol, simulator, car speakers; firmware folder | Protocol tests byte-exact; simulator demo recorded as screenshots; firmware README |
| **8** | Government portal: overview, queue, map, case file, work orders, field view, analytics, team, profile, settings, platform admin, SLA and escalation | E2E journeys 3–5 green; RLS scope proven |
| **9** | Story pages: welcome page landing story (shader, scroll story), city scorecard, ward profiles, helmet page, how-it-works, safety, privacy, terms; `/demo` | Landing reviewed against the anti-slop checklist; Lighthouse targets |
| **10** | Notifications (in-app + web push), settings, account deletion and data download, Kannada strings | Push works in Chrome; deletion removes data |
| **11** | Full hardening: click audit, visual review of every screenshot, accessibility, performance, security self-check, README rewrite (honest status table) | Everything in section 12 green; `docs/FINAL-REPORT.md` with evidence |

After each phase: commit locally with a clear message (`git commit`), refresh Graphify, update `docs/PROGRESS.md`, and give the owner a short plain-language summary: what works now, what to look at, and whether anything needs them. Say plainly when nothing needs them. Do not list internal test steps as questions.

---

## 14. Owner steps (stop and ask only for these)

1. **Supabase project (Phase 2).** If Docker is installed, build and test against local Supabase (`supabase start`) first and keep going. To use a hosted project, ask the owner to create a new free Supabase project named `roadsense` (do not create it yourself) and paste the project URL and anon key into `.env.local`; ask them to put the service role key there themselves, never in chat. Then link with the Supabase CLI and push migrations only after they say yes.
2. **Google sign-in:** the owner creates a free Google Cloud OAuth client and enables the Google provider in Supabase (write them a step-by-step in `docs/OWNER-SETUP.md`). Until then, the email code works and the Google button shows "coming soon" only in development.
3. **First platform admin:** ask the owner which email should be the first platform admin; the seed script creates that admin. Do not guess.
4. **Email sender for real users:** before real users, the owner connects a free email sender (such as Resend) as custom SMTP in Supabase. Build and test with Supabase's built-in sender until then.
5. **Web push keys:** generate VAPID keys locally into `.env.local` (no account needed); tell the owner they exist, never print the private key.
6. **Paid component tiers (HorizonX, uiarc Pro, BoardUI Pro, affectUI Pro):** never buy or sign up. Use free parts only.
7. **GitHub push and deployment (Vercel):** only after the owner looks at the app and says yes. Pushing will replace the old prototype on the public repo's main branch, so ask first and suggest pushing the `v2-rebuild` branch and opening a pull request instead of overwriting `main`.

Everything else, decide yourself, write the reason in `docs/DECISIONS.md`, and keep building.

---

## 15. Final checklist (all must be true before you say "done")

- [ ] Old prototype tagged `v1-prototype`; repo cleaned as in section 3; logo unchanged and used everywhere (app icon, favicon, PWA icons, navbar, landing, emails).
- [ ] Opening the site or the installed app always starts at sign-in when signed out; riders sign in with email code or Google; officers only by invite with an authenticator app; each role lands in the right place.
- [ ] Works as a website (phone, tablet, desktop browsers) and installs as an app (Android, iPhone, desktop).
- [ ] All maps, search and routing use free OpenStreetMap-based services through `lib/geo/`, with a Google provider stub ready for later. No paid keys.
- [ ] Rider can: find their location, search a place, get routes with hazard counts, start a ride, hear and feel warnings, report a hazard with photo + GPS in 3 taps, confirm or dispute hazards, see their reports move to Fixed, set alert distance and language.
- [ ] Helmet module pairs over Web Bluetooth in Chrome; simulator works everywhere; protocol documented and tested; firmware folder present and marked untested.
- [ ] Car speakers test works; Ride Mode car layout works.
- [ ] Government: each role sees only its wards; queue, map, case file, work orders, field upload with GPS check, SLA, escalation, analytics, exports, officer profiles, ward profile pages all work.
- [ ] Freshness (24 h waterlogged, 7 days structural) and SLA jobs run and are tested.
- [ ] Honesty labels present: prototype helmet, demo city workspace, demo data; no RoadScan, no fake AI, no fake stats.
- [ ] Every page checked at phone, tablet and desktop sizes in light and dark; every button clicked; zero console errors.
- [ ] Accessibility, performance and PWA targets met, with evidence in `docs/FINAL-REPORT.md`.
- [ ] README rewritten: what RoadSense is, how to run it, honest status table (works today / prototype / future), and screenshots.
- [ ] Nothing pushed or deployed without the owner's yes.
