# DESIGN.md: TEGUK Soft Botanical Pastel Unified Hub

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Design Read

Minimalist, calm, sunlit pastel QR dining and interactive coffee/warung crafting hub for dine-in guests and F&B staff at TEGUK Kopi & Warung, structured around four core UX principles: Unified Interface / Hub, Feature Consolidation, Progressive Disclosure, and Minimalist Design with a Soft Botanical Pastel palette (user-pinned).

## 1. Visual World & Soft Botanical Pastel Palette (User-Pinned, WCAG AA Verified)

- **Primary Ground (Warm Oat Cream):** `#FAF7F2` (replaces heavy stone or dark slabs with airy, calm daylight warmth)
- **Pastel Coffee Stage (Soft Matcha Sage):** `#EAF2EC` (frames the sunlit borosilicate glass and warm coffee tones gently; `#232A26` text = 12.87:1 PASS, `#49574F` muted = 6.67:1 PASS)
- **Pastel Warung Stage (Soft Peach Milk):** `#F7ECE6` (frames warm ceramic stoneware and fresh banana leaf naturally; `#232A26` text = 12.65:1 PASS, `#5B4A42` muted = 7.23:1 PASS)
- **Secondary Warm Neutral (Warm Buttercream):** `#F3EDE2` (`#232A26` text = 12.60:1 PASS)
- **Clean Card & Sheet Surface:** `#FFFFFF` with whisper-soft `#E3DED5` hairlines
- **Primary Ink (Deep Espresso Ink):** `#232A26` (`13.74:1` on `#FAF7F2` PASS)
- **Muted Ink:** `#525E57` (`6.34:1` on `#FAF7F2` PASS)
- **Primary Action (Soft Eucalyptus Green):** `#356854` (`#FFFFFF` text = `6.44:1` PASS)
- **Warm Culinary Accent (Soft Cinnamon Terracotta):** `#9A4E31` (`5.60:1` on `#FAF7F2` PASS; `#FFFFFF` text = `5.99:1` PASS)
- **Operational KDS Dark Mode:** `#111315` surface with `#F4F5F6` ink (`17.06:1` PASS) retained strictly for staff Barista & Kitchen displays.

## 2. Typography

- **Display (`--font-display`):** `Bricolage Grotesque` (weights 400, 500, 600; `-0.03em` tracking; optical sizing auto).
- **Body (`--font-sans`):** `Figtree` (weights 400, 500, 600, 700). Calm, legible controls and menu listings.
- **Technical / Tabular (`--font-mono`):** `DM Mono` strictly for IDR tabular pricing, drink ratios, table codes, and order timestamps.

## 3. Four UX Principles Applied

1. **Unified Interface / Hub (`TableHubClient` + `HomeHubShell`):**
   - Landing (`/`), table QR landing (`/m/[tableCode]`), `/racik-kopi`, and `/racik-mangkuk` all open the exact same calm hub without forcing guests to jump across disconnected pages.
   - A single minimalist segmented pill switcher lets guests toggle instantaneously between `Racik Kopi`, `Racik Piring`, and `Menu (28)` while keeping their active table pill (`Meja 01 · Rumah Kaca`) and shared persistent cart intact.
2. **Feature Consolidation:**
   - Replaced fragmented multi-step wizard tabs (`Gelas & Kopi / Susu & Sirup / Es & Topping / Profil`) and duplicate landing promo sections with one uncluttered 2-column craft studio: sunlit visual preview on the left, 3 essential calm choices on the right.
3. **Progressive Disclosure (`<details className="pastel-disclosure">`):**
   - Only essential everyday choices appear by default (`Pilih Ukuran & Es`, `Racikan Kopi & Susu`, `Gula & Topping` for coffee; `Nasi & Porsi`, `Lauk Utama & Sayur`, `Sambal & Pedas` for warung plate).
   - Precision controls (`Atur Takaran Presisi: Susu & Manis`), analytical tools (`Profil Rasa, Kalori & Simpan Resep`), and optional extras (`Tambah Telur, Perkedel & Kerupuk`) remain neatly collapsed until tapped.
4. **Minimalist Design (Minimalisme):**
   - Generous whitespace, whisper borders, rounded pill actions, single-line footer, and one focal subject per column so every tap feels immediate and effortless.

## 4. Photorealistic Glass & Liquid Physics (`CoffeeGlassCanvas`)

- **Borosilicate Geometry:** Curved tapered silhouette, inner refraction wall, thick 19px optical crystal punt with glass rim meniscus and directional warm sunlight cast shadow.
- **Refracted Tabletop Caustic:** Warm amber/emerald light beam projected across the pastel tabletop beside the glass, dynamically tinted by the active drink liquid.
- **Beer-Lambert Cylindrical Liquid & Volumetric Blending:** Center-transmissive depth gradient, 34 volumetric swirling espresso-into-milk cloud puffs, animated ribbon streams when stirred, and 9 caramelized gula aren tiger-stripe wall drips.
- **Sculpted 3D Crystal Ice & Condensation:** Multi-faceted refractive floating ice cubes with internal specular facets, submerged refraction tint, 28 dew droplets with micro-shadows and vertical gravity streaks, plus pillowy crema / sea-salt foam meniscus with concentric pour ripples.
- **Direct Pointer Manipulation:** Guests drag directly across the glass to physically slosh the liquid, rotate ice cubes, sweep the brushed steel bar spoon, and blend layers smoothly.

## 5. R-31 Decision Ledger

- **Why Soft Botanical Pastel (`#FAF7F2`, `#EAF2EC`, `#F7ECE6`)?** Explicitly requested by the user to replace dense dark/heavy editorial sections with a calm, approachable pastel atmosphere while maintaining full WCAG AA contrast (`5.60:1` to `13.74:1`).
- **Why Unified Hub on `/` instead of separate landing + builder routes?** Eliminates navigation confusion so first-time visitors immediately see and play with the interactive coffee glass, warung plate, and menu in one place, while `/m/[tableCode]` QR deep links still authenticate and route seamlessly.
- **Why `<details>` Progressive Disclosure over multi-step tabs?** Keeps common orders achievable in 2-3 taps with zero hidden traps, while preserving 100% of TEGUK's precision sliders, flavor radar, saved recipes, and warung add-ons for power users.
- **Why sunlit borosilicate optics + tabletop caustics?** Flat trapezoid canvas shapes read as clipart; physical rim thickness, curved specular glass streaks, refracted caustic shadows, volumetric coffee clouds, and condensation beads make the drink feel tactile and real.
