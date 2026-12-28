# RoadSense Design System

**Aesthetic Direction:** Calm, confident, civic, fast. Built to be trusted at 8 AM in monsoon rain on Old Airport Road. High legibility, restrained chrome, zero decorative noise.

---

## 1. Color Tokens

Default theme follows system preference (`light` / `dark`), with explicit user override.

### Brand & Surfaces
| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `--rs-navy` | `#142536` | `#0B1520` | Primary brand mark, headings (light), deep chrome (dark) |
| `--rs-navy-elevated` | `#1E354D` | `#142536` | Secondary dark surfaces, buttons, active nav |
| `--rs-orange` | `#F28C28` | `#F59B42` | Brand accent, primary CTA, road centerline. **Never used for danger/error.** |
| `--rs-orange-hover` | `#D9781A` | `#F28C28` | Hover/active state for primary CTA |
| `--rs-bg` | `#F8FAFC` | `#0A121B` | Page canvas (warm off-white in light, deep slate-navy in dark) |
| `--rs-surface` | `#FFFFFF` | `#111E2C` | Cards, panels, bottom sheets |
| `--rs-surface-muted` | `#F1F5F9` | `#18293B` | Inputs, secondary pills, table headers |
| `--rs-border` | `#E2E8F0` | `#23374D` | 1px structural dividers & hairlines |
| `--rs-text` | `#142536` | `#F1F5F9` | Primary body & headings (WCAG AAA on surface) |
| `--rs-text-muted` | `#475569` | `#94A3B8` | Secondary metadata, helper copy (WCAG AA+) |

### Semantic Severity Scale (Strictly Separate from Brand Orange)
| Severity | Light Fill / Text | Dark Fill / Text | Map Pin Hex |
|---|---|---|---|
| **Critical** | `#FEF2F2` / `#B91C1C` | `#450A0A` / `#FCA5A5` | `#DC2626` |
| **High** | `#FFFBEB` / `#B45309` | `#451A03` / `#FCD34D` | `#D97706` |
| **Moderate** | `#FEFCE8` / `#A16207` | `#422006` / `#FDE047` | `#CA8A04` |
| **Stale** | `#F1F5F9` / `#475569` (dashed border) | `#1E293B` / `#94A3B8` (dashed border) | `#64748B` (dashed ring) |
| **Fixed / Resolved** | `#F0FDF4` / `#15803D` | `#052E16` / `#86EFAC` | `#16A34A` |

---

## 2. Typography

- **UI Sans:** `Geist` (`next/font/google`), fallback `Noto Sans Kannada`, `system-ui`, `sans-serif`.
- **Numeric / Technical Mono:** `Geist Mono` (`next/font/google`) with `font-variant-numeric: tabular-nums` for distances (`240 m`), speeds (`38 km/h`), SLA clocks (`03:42:10`), hazard IDs, and timestamps.
- **Kannada:** `Noto Sans Kannada` (`next/font/google`) loaded cleanly alongside Geist for `kn` locale.

### Type Scale
| Role | Size / Line-Height | Weight | Tracking |
|---|---|---|---|
| Display Hero | `clamp(2rem, 4vw, 3.25rem)` / `1.08` | 700 | `-0.03em` |
| Page Title | `1.5rem` (24px) / `1.25` | 700 | `-0.02em` |
| Section Heading | `1.125rem` (18px) / `1.35` | 600 | `-0.015em` |
| Body | `0.9375rem` (15px) / `1.55` | 400 | `0` |
| UI Label | `0.875rem` (14px) / `1.4` | 500 | `0` |
| Caption / Meta | `0.75rem` (12px) / `1.4` | 500 | `0.01em` |

*Rules:* Sentence case for labels (no all-caps eyebrows everywhere). Max body line length ~72ch.

---

## 3. Spacing, Radius & Elevation

- **Base unit:** `4px` (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Touch targets:** Minimum `48 × 48px` for all interactive controls in the rider/gov apps; minimum `72 × 72px` for Ride Mode controls.
- **Border Radius:**
  - `6px` (`--rs-radius-sm`): Badges, compact chips, table rows.
  - `10px` (`--rs-radius-md`): Buttons, inputs, list items.
  - `16px` (`--rs-radius-lg`): Cards, dialogs, floating map search bar.
  - `24px` (`--rs-radius-sheet`): Mobile bottom sheets (top corners).
  - `9999px`: Pills, map FABs, location dot.
- **Elevation:** Flat 1px borders (`--rs-border`) on pages; subtle crisp shadows only on floating map overlays, sheets, and popovers:
  - `--rs-shadow-float`: `0 4px 16px -2px rgb(20 37 54 / 0.12), 0 1px 3px rgb(20 37 54 / 0.08)`
  - `--rs-shadow-sheet`: `0 -8px 30px -4px rgb(20 37 54 / 0.16)`

---

## 4. Custom Map Marker Set

All map markers are rendered as crisp custom SVGs (no emoji, no raster icons):
- Teardrop pin filled with the severity hex (`#DC2626`, `#D97706`, `#CA8A04`, `#64748B`, `#16A34A`), 2px white/dark-surface halo for contrast on both light and dark map tiles.
- Inside each pin: a simple single-stroke white glyph per category (pothole cavity, water wave, open drain grate, manhole ring, debris cone, uneven road wave, crack, fallen tree, road edge).
- **Stale hazards:** Slate fill with a dashed outer ring (`stroke-dasharray="3 2"`).
- **Clusters:** Circular badge displaying tabular count, colored by the highest severity hazard inside the cluster.
- **Selected pin:** Scales to `1.18` with a single one-shot ripple pulse (never infinite loop).

---

## 5. Motion Rules (Emil Kowalski Philosophy)

- **Tokens:**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (entrances, exits, popovers)
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (on-screen layout morphs)
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` (Vaul sheets & side panels)
- **Rules:**
  - Never animate high-frequency keyboard actions (⌘K command palette, J/K queue navigation).
  - Never use `transition: all` or `scale(0)`. Start entrances from `scale(0.95)` + `opacity: 0`.
  - Only animate GPU-composited properties (`transform`, `opacity`).
  - Nothing loops infinitely except the active "speaking" voice indicator in Ride Mode.
  - Respect `prefers-reduced-motion: reduce` globally (disable non-essential motion, pause WebGL shader).

---

## 6. Anti-AI-Slop Checklist (Enforced Every Phase)

- Zero purple/blue AI gradients.
- Zero stacked glassmorphism cards.
- Zero emoji as UI icons (use Lucide icons or custom SVGs).
- Zero generic 3-column icon+title+2-line feature grids.
- Zero fake testimonials, partner logos, or invented statistics.
- Zero lorem ipsum. Every word is real RoadSense copy written for Bengaluru riders and city engineers.
