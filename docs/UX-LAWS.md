# UX Laws Applied in RoadSense

Every screen in RoadSense applies five core UX laws. This document tracks where each law is implemented and verified.

---

## 1. Hick's Law (Minimize Choices Per Step)
- **Welcome / Sign-In (`/`):** One clear primary action card (Continue with Google or Email me a code). Secondary story sits cleanly below the fold.
- **Report Flow (`/app/report`):** Shows **6 large primary hazard tiles** (Pothole, Waterlogged, Open drain, Manhole, Debris / construction, Uneven road). Less common categories (cracks, fallen tree, damaged edge, other) live under a single "More" disclosure.
- **Ride Mode (`/app/ride`):** Strips away all chrome. Shows only next turn, current road, speed, next hazard ahead, and a large 72px+ **End ride** button.
- **Government Queue (`/gov/queue`):** Default view highlights actionable saved views ("New today", "Overdue", "Waterlogging") rather than overwhelming officers with raw filters first.

## 2. Postel's Law (Accept Messy Input, Deliver Clean Output)
- **Place Search (`/app`, `/app/route`):** Accepts partial Bengaluru area names, landmarks, pin codes, and common typos via Photon + Nominatim fallback biased to the Bengaluru bounding box.
- **Report Location (`/app/report`):** Automatically locks onto GPS, waits gracefully if accuracy > 30m, and always allows dragging the pin to the exact spot.
- **Photo Upload (`/app/report`, `/gov/field`):** Accepts any image format/size from camera or gallery, silently resizes to ≤1600px, re-encodes to WebP/JPEG via canvas, and strips EXIF metadata.
- **OTP Input (`/`):** Accepts typing, auto-advances across 6 boxes, and supports pasting the full 6-digit code in one action.

## 3. Tesler's Law (The System Carries the Complexity)
- **Automatic Jurisdiction Routing:** Riders never pick a ward or city corporation; PostGIS `ST_Covers(ward.boundary, point)` resolves the ward, division, and corporation automatically on report submission.
- **Automatic Duplicate Merging:** Submitting a report within 25m (40m for waterlogging) of an active same-category hazard automatically merges it as a community confirmation.
- **Automatic Freshness & SLA Escalation:** `pg_cron` jobs handle 24h/7d staleness and overdue work-order escalations to division heads without manual intervention.
- **Address Resolution:** Reverse geocoding automatically populates road name and locality.

## 4. Goal-Gradient Effect (Visible Progress Toward Completion)
- **Report Flow (`/app/report`):** Clear 3-step indicator (Photo & spot → Category → Sent).
- **My Reports (`/app/reports`):** Every rider report displays a linear progress track: `Reported → Confirmed → Assigned → Fixed → You confirmed`.
- **Government Work Orders (`/gov/work-orders`, `/gov/hazards/[id]`):** Live SLA countdown and stage progression from New to Closed.
- **Rider Onboarding:** Compact 3-step progress bar with skip available after step 1.

## 5. Doherty Threshold (<400ms Perceived Response)
- **Optimistic UI:** Confirmations ("Still there" / "It's gone"), report submissions, and queue triage actions update the UI immediately with instant toast feedback while syncing in the background.
- **Skeleton States & Lazy Loading:** MapLibre loads cleanly with instant shell paint; route and hazard panels show crisp skeletons rather than layout jumps.
- **Instant Map Feedback:** Tapping a pin lifts it immediately and opens the sheet without waiting for secondary requests.
- **Offline Queue:** Reports made on weak/no connectivity save to IndexedDB instantly and display "Waiting to send" instead of hanging.
