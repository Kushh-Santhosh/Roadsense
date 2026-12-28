# RoadSense v2 Flagship Design Direction

## Five-Line Direction (`unslop`)
- **Product:** A community road-hazard reporting and early-warning map built for Bengaluru two-wheeler riders, drivers, and ward road engineers.
- **Character:** Alert, architectural, calm under pressure, street-ready.
- **World:** Wet Bengaluru asphalt at dawn, reflective civic signage, and precision road-instrument glass.
- **Moments:** The full-bleed live Bengaluru vector map with crafted hazard pins (and inside the landing hero's iPhone 16 Pro frame), plus the bike-mount Ride Mode sliding warning card with its live distance countdown.
- **Signature:** The crisp RoadSense road-orange (`#F28C28`) centerline and waypoint rhythm — appearing sparingly as the primary action, active route/progress line, and fresh-report beacon.

---

## Typography System
- **Display (`--font-display`):** `Bricolage Grotesque` (600, 700, 800) — tight tracking (`-0.025em` to `-0.035em`), used exclusively for hero headlines, page titles, and Ride Mode callouts.
- **UI & Body (`--font-geist-sans`):** `Geist` (400, 500, 600) — crisp, restrained, max measure `68ch`.
- **Telemetry & Data (`--font-geist-mono`):** `Geist Mono` with `font-variant-numeric: tabular-nums` — reserved strictly for speeds (`34 km/h`), distances (`240 m`), SLA clocks, counts, and BLE frames.
- **Kannada fallback (`--font-kannada`):** `Noto Sans Kannada`.
- **Mobile input floor:** All `<input>`, `<textarea>`, and `<select>` controls use `text-base` (`16px`) on mobile to prevent iOS Safari auto-zoom.

---

## Color & Surface Ramp (Derived from the RoadSense Logo)
Brand logo stays **100% unchanged** (`#142536` navy + `#F28C28` road orange).
- **Light surfaces:** Architectural cool-warm off-white canvas (`#F6F7F9`), crisp pure white surface (`#FFFFFF`), muted control fill (`#EEF1F5`), quiet 8% navy hairline (`rgba(20, 37, 54, 0.09)`).
- **Dark surfaces:** Deep asphalt navy (`#080E16`), elevated slate-navy (`#0F1926`), secondary fill (`#162436`), quiet white hairline (`rgba(241, 245, 249, 0.09)`).
- **Primary ink on light for small text:** `#B45309` (amber-700, ≥4.6:1 contrast) — brand orange `#F28C28` is used for fills with dark `#142536` text (≥8:1 contrast) or large accents/icons.
- **Apple Maps frosted material (`.rs-material`):** ONLY for overlays floating directly over the live map (search pill, quick filter pills, 3-snap sheet, bottom dock). Never stacked glass-on-glass inside pages.
- **Elevation declared once:** Hairline border OR soft offset shadow (`0 12px 32px -8px rgba(8,14,22,0.18)`), never both screaming together.

---

## Skill & UX Law Rules Applied on Every Screen
1. **Impeccable (`craft-floor.md`):** Zero eyebrows/kickers, zero decorative 01/02 numbers, zero gradient text, zero nested cards, zero same-size icon+text card grids as landing structure, themed `::selection` / caret / scrollbars / focus rings.
2. **Apple Design (`apple-design`):** Pointer-down press feedback (`active:scale-[0.97]`), 1:1 draggable 3-snap Vaul bottom sheet (`[0.16, 0.48, 0.9]`), interruptible springs (`bounce: 0` default, subtle bounce only on momentum release).
3. **Mobile Native (`mobile-native`):** `100dvh` app views, `100svh` hero, `env(safe-area-inset-*)` top & bottom, `touch-action: manipulation`, `user-select: none` on controls, ≥44px touch targets (≥72px in Ride Mode), zero horizontal overflow.
4. **Emil Kowalski (`emil-design-eng`):** Explicit transform/opacity transitions, zero `transition: all`, zero `scale(0)`, zero animation on keyboard palette (`⌘K`) or `J`/`K` table selection, full `prefers-reduced-motion` support.
5. **UX Laws:**
   - **Hick:** 6 primary report tiles (rest under More); 1 primary CTA per screen; quick filter pills on map.
   - **Postel:** Photon/Nominatim tolerant search, draggable report pin, any-size image compressed & EXIF-stripped, 6-box paste-ready OTP.
   - **Tesler:** Auto ward/corporation via PostGIS, auto duplicate merge (25 m / 40 m waterlogging), auto freshness & SLA escalation.
   - **Goal-gradient:** 3-step dots in Report, 5-stage tracker in My Reports, live distance countdown bar in Ride Mode.
   - **Doherty (<400ms):** Instant pointer-down feedback, optimistic votes, shimmer skeletons, persistent map canvas while peeking sheet.
