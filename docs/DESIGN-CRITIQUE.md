# RoadSense v2 Honest Design Critique (Before Redesign)

**Reviewed against:** Apple Maps, Google Maps, Linear, Vercel Dashboard, Impeccable (`craft-floor.md`), `design-taste-frontend`, `apple-design`, `mobile-native`, `emil-design-eng`, and `unslop`.

---

## Global Issues Across the App
1. **Default SaaS-template typography:** `Geist` alone is used at `font-bold`/`font-extrabold` for both display headlines and body copy. There is no distinctive display personality separating editorial headlines from utilitarian UI labels.
2. **Every screen feels boxed in cards:** Rounded `border` rectangles wrap content even where hairlines, full-bleed surfaces, or open space would feel calmer and more native (e.g., `/app/report`, `/app/ride`, `/app/me`, `/app/devices`, `/gov` KPI cards).
3. **Weak motion & press feedback:** Buttons lack instant Apple-style pointer-down press feedback (`scale(0.97)` on active). Navigation tabs and segmented filters jump instead of gliding with shared-element (`layoutId`) springs. The Ride Mode warning card snaps in instead of sliding cleanly with a live countdown bar.
4. **Input zoom risk & safe-area gaps on real phones:** Several search and text inputs use `text-sm` (`14px`), which triggers unwanted auto-zoom on iOS Safari. Floating map chrome lacks `env(safe-area-inset-top)` padding on notched phones.
5. **Same-size card grids on the landing page:** The scroll story (`Scene 1–4`) renders as a generic 2×2 grid of identical rounded cards instead of an alternating editorial story showing real app UI artifacts and a real iPhone 16 Pro frame hero.

---

## Screen-by-Screen Critique

| Screen | What feels bland / generic / template-like | Fix target in redesign |
|---|---|---|
| **`/` Welcome & Landing** | No live Bengaluru map preview in an iPhone frame; shader streaks looked blocky in light mode; `Scene 1–4` is a generic 2×2 box grid; `Three ways` uses plain list rows without visual hierarchy. | Asymmetric hero with **real interactive map inside an iPhone 16 Pro CSS frame**, `Bricolage Grotesque` display type, restrained wet-asphalt shader, alternating scroll story with real mini-UI pieces (Report tiles, Confirmation bar, Ride warning + Helmet pulse, Work order ticket). |
| **`/app` Rider Map** | Desktop still has a solid white boxed left sidebar next to the map instead of a floating Apple Maps frosted surface; phone has NO draggable **3-snap bottom sheet** (`peek`, `half`, `full`) showing nearby hazards at a glance; quick filter chips (Potholes, Waterlogged, Open drain, Fresh) are hidden inside a dropdown. | Full-bleed `100dvh` map edge-to-edge. Floating translucent search pill + scrollable quick filter pills. **Interactive 3-snap Vaul bottom sheet** on phone (`peek`: live count + Start ride; `half`: nearby hazards list / selected hazard detail; `full`: full ward & trust timeline). Floating card on tablet/desktop. |
| **Hazard Map Pins** | Single-layer teardrops look functional but flat; no subtle directional shadow, no inner badge depth, no living pulse ring for newly reported (<2h) hazards. | Crafted civic pins with crisp inner ring, refined vector glyph, concentric severity cluster bubbles, and restrained pulse on fresh reports. |
| **`/app/report` Report Flow** | Feels like a generic 3-step web form in a centered container with a dashed `<label>` file box. Not camera-first, not one-handed. | **Full-screen dark camera viewfinder (`100dvh`)** using `getUserMedia` rear camera (graceful fallback to native capture/gallery), floating GPS accuracy pill, Apple-style bottom shutter button → **big 1-hand icon tiles** with sticky send CTA → **animated spring confirmation checkmark**. |
| **`/app/ride` Ride Mode** | Pre-ride screen is a plain centered card instead of a bold launch sheet; active warning card is static with no live distance countdown bar or voice-speaking orb. | Bike-mount ultra-legible cockpit: large tabular speed, **spring-sliding warning card with animated distance countdown bar (`240 m → 120 m → 60 m`)**, voice-speaking orb, massive 72px+ thumb controls, and full-bleed 3D dark map. |
| **`/app/route` Directions** | Boxed white left column cuts the map aggressively; no quick From/To swap button. | Full-bleed map with floating translucent Apple Maps route sheet, swap button, hazard-count pills, clear green **Smoother route** highlight. |
| **`/gov/*` Government Portal** | KPI cards look generic and oversized; table rows are airy/tall with text labels instead of calm Linear-style status dots & high density; no `J`/`K` keyboard row highlight in queue; header wraps awkwardly on `390×844` phone. | **Linear / Vercel operations console**: crisp hairline metric strip (not 4 boxy cards), dense 44px rows with semantic status dots and tabular timestamps, keyboard-navigable queue (`J`/`K`/`V`), refined Kanban board, and clean slide-over inspector. |
| **`/app/devices`, `/app/reports`, `/app/me`, `/app/settings`, `/city`, `/demo`** | Functional but flat; generic rounded cards repeated across every page; `/city` shows 12 uniform boxes. | Elevated hairline architecture, `Bricolage Grotesque` headings, consistent `44px+` touch targets, `16px` mobile inputs, spring segmented controls, polished light/dark parity. |

---

## After Redesign Verification Summary

Visual review performed on `docs/screenshots/redesign-after/` across `390×844`, `768×1024`, and `1440×900` in light & dark modes (note: `docs/screenshots/redesign-before/` only retained `welcome-390-light.png` after the local DB container reset; comparison is against the itemized critique above).

| Area | What Changed & Verified |
|---|---|
| **`/` Landing & Welcome** | Asymmetric `Bricolage Grotesque` + `Geist` hero with live interactive Bengaluru `<RoadMap />` inside a CSS iPhone 16 Pro frame (`PhoneMockupHero`), restrained wet-asphalt shader, alternating Ramamurthy Nagar → Koramangala editorial scroll story with real mini-UI artifacts. Axe-core: 0 critical/serious violations. |
| **`/app` Rider Map** | Full-bleed `100dvh` edge-to-edge map, floating frosted search pill + circular 44px Alerts & Profile links on phone, scrollable quick filter chips (`All`, `Critical`, `Potholes`, `Waterlogged`, `Open drain`, `Fresh`), crafted layered pins with fresh-report pulse & cluster bubbles, floating left frosted panel on desktop/tablet. Replaced Vaul `Drawer.Root` (which leaked its portal onto desktop and hijacked `aria-hidden` across the whole app) with a non-modal, GPU-composited Motion 3-snap draggable sheet (`peek`/`half`/`full`) with keyboard-accessible handle. |
| **`/app/route` Directions** | Full-bleed map with floating frosted Apple Maps route composer, From/To swap button, bottom results tray with green `Smoother` badge, and clean non-overlapping MapLibre attribution pill padding. |
| **`/app/report` Report Flow** | Full-screen `100dvh` dark camera viewfinder (`getUserMedia` rear camera + native file-capture fallback), opaque frame-1 contrast (`#080E16` / `text-slate-300`), semantic `role="progressbar"` step dots, 6 big crafted `CategoryGlyph` icon tiles, sticky bottom CTA, spring checkmark confirmation. Axe-core: 0 critical/serious violations. |
| **`/app/ride` Ride Mode** | Full-bleed dimmed dark launch sheet + heading-up 3D active cockpit with spring-sliding Warning Card, live distance countdown bar, giant tabular speed, and `72px+` thumb controls. |
| **`/gov/*`, `/admin`, `/city`** | Linear/Vercel-style 232px sidebar, `⌘K` quick jump, razor-sharp `gap-px` hairline 2×2/4-col metric strips, dense queue with status dots & `J`/`K`/`V`/`Enter` keyboard nav, deduped status subtitles, themed Recharts tooltip, and hairline `/city` ward scorecard table with critical share bars (replacing 12 boxy cards). |
