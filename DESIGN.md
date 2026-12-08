# DESIGN.md: TEGUK Architectural Hospitality System

Dial: ENERGY 2 / RHYTHM 3 / MOTION 2

## Design Read

Commercial Indonesian glasshouse specialty coffee and modern warung QR web app for dine-in guests and F&B staff, in an Architectural Travertine & Teak Canopy editorial hospitality language, dial ENERGY 2 / RHYTHM 3 / MOTION 2.

## 1. Visual World & Color Strategy

- **Primary Ground (Warm Travertine Limestone):** `#EFEBE3` (replaces sterile SaaS white with tactile architectural stone matching glasshouse concrete & daylight)
- **Alternate Ground (Sunlit Concrete):** `#E3DDD2` (anchors location and secondary bands without harsh borders)
- **Card / Sheet Surface:** `#FAF8F4` with crisp `#CFC8BA` hairlines
- **Committed Deep Band (Deep Teak Canopy):** `#162922` (carries the dual craft studio showcase and closing footer band; `#EFEBE3` text = 12.85:1 WCAG AA PASS)
- **Bar & Plating Stage Surface:** `#141A17` / `#16211C` (backlit studio stage so glass refraction, espresso crema, and organic food cutouts command immediate visual focus; `#EFEBE3` text = 14.84:1 PASS)
- **Espresso Ink:** `#181A17` (14.73:1 on `#EFEBE3` PASS)
- **Warm Stone Muted Ink:** `#4B4F48` (7.03:1 on `#EFEBE3` PASS)
- **Primary Action (Deep Forest Leaf):** `#1B4D3E` (`#FFFFFF` text = 9.64:1 PASS)
- **Warm Culinary Accent (Burnished Gula Aren):** `#8B4519` on light (5.96:1 PASS) and `#E8B87E` on dark canopy (8.43:1 PASS)
- **Operational KDS Dark Mode:** `#111315` surface with `#F4F5F6` ink (17.06:1 PASS) strictly for Barista & Kitchen display visibility.

## 2. Typography (Non-AI-Default Pairing)

- **Display (`--font-display`):** `Bricolage Grotesque` (weights 400, 500, 600; tight `-0.03em` to `-0.04em` tracking; optical sizing auto). Chosen over generic serif/sans defaults for architectural Indonesian specialty-cafe warmth and sculptural headline clarity.
- **Body (`--font-sans`):** `Figtree` (weights 400, 500, 600, 700). Clean, legible 16px hospitality menu rows and instructions.
- **Technical / Tabular Telemetry (`--font-mono`):** `DM Mono` strictly for IDR tabular pricing, barista extraction specs (`36g DOSE / 4°C / 250 ML`), table codes, and receipt numbers.

## 3. Layout & Composition Rules

- **One Section Per Screen on Landing (`/`):** Full-bleed edge-to-edge architectural glasshouse hero occupies the entire initial viewport (`100svh`) with zero second-section heading peeking in and zero ALL-CAPS eyebrow above H1.
- **Editorial Variety Without Box Slop:**
  1. Screen 1: Full-bleed glasshouse photograph + asymmetric 7/5 display headline & action row.
  2. Screen 2: Committed Deep Teak Canopy (`#162922`) asymmetric `tall-small` dual craft showcase (Barista Pour Studio 5:6 left, Etalase Warung Modern 6:5 offset right).
  3. Screen 3: Authentic typographic ruled menu sheet (1px hairlines, 16px names, tabular prices) paired beside an uncaptioned 3-photo architectural Trio.
  4. Screen 4: Monumental address type moment (`Pajajaran Indah, Bogor.`) + 3 venue zone columns + closing full-width `TEGUK` architectural wordmark.
- **Equal Container Edges:** Shared `max-w-[1240px]` wrapper with consistent `px-5 sm:px-8` gutters across header, sections, and footer.

## 4. Motion & Interaction Craft

- **Curves:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for UI entry/response; `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for sheets; spring physics (`bounce: 0.14-0.16`, `duration: 0.42s`) for food plating drops.
- **Pointer-Down Response:** All actionable buttons use `.press-tactile` (`scale(0.97)` on `:active`, 150ms) and fine-pointer hover photo zoom (`1.03x` gated by `@media (hover: hover) and (pointer: fine)`).
- **Direct Manipulation:** Barista Pour Studio canvas captures horizontal pointer drag (`setPointerCapture`) directly on the glass to drive wave slosh physics, rotating ice cubes, brushed bar spoon movement, and progressive liquid blending.
- **Organic Cutout Plating:** Etalase Warung Modern renders alpha-matted transparent PNG food cutouts directly over a textured banana-leaf stoneware plate with realistic drop shadows, eliminating geometric circle crops and white plate rims.
- **Reduced Motion & Transparency:** Full `@media (prefers-reduced-motion: reduce)` and `@media (prefers-reduced-transparency: reduce)` fallbacks.

## 5. R-31 Decision Ledger

- **Why warm travertine `#EFEBE3` + deep teak canopy `#162922`?** Mirrors TEGUK's physical glasshouse concrete floor and lush teak canopy, replacing sterile default white.
- **Why `Bricolage Grotesque` + `Figtree` + `DM Mono`?** Breaks generic AI serif/sans clustering while giving headlines sculptural personality and keeping prices/specs razor-aligned.
- **Why full-bleed hero + ruled menu book instead of card grids?** Real flagship specialty cafes lead with architecture and readable typographic menus, not SaaS promo widgets.
- **Why dark backlit stages for both studios?** High contrast frames luminous glass refraction and vivid Indonesian food photography without visual noise.
- **Why organic alpha-matted cutouts on banana leaf?** Eliminates amateur circular plates-on-a-plate artifacts so custom plating looks genuinely appetizing.
