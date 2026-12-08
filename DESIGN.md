# DESIGN.md: TEGUK Playful Bento Customizer & 3D WebGL Pastel Hub

Dial: ENERGY 2 / RHYTHM 2 / MOTION 3

## Design Read

Minimalist, calm, sunlit pastel QR dining and interactive 3D coffee/warung crafting hub for TEGUK Kopi & Warung, fusing Dribbble flagship customizer craft (Gm Shamim Playful Bento Tray + Visual Swatch Grids, Nixtio Floating Spec Pins + Segmented Pastel Arc Gauge, Victoria Grinevich Dynamic Mood Stage + Photo Preset Dock, Peno Lab Espresso Capsule CTA & Progressive Rows) with a real-time Three.js WebGL 3D photorealistic borosilicate coffee glass.

## 1. Visual World & Soft Botanical Pastel Palette (User-Pinned, WCAG AA Verified)

- **Primary Ground (Warm Oat Cream):** `#FAF7F2` (`#232A26` ink = `13.74:1` PASS, `#525E57` muted = `6.34:1` PASS)
- **Dynamic Mood Coffee Stage:**
  - Classic Kopi Susu / Oat / Pandan: Soft Matcha Sage `#EAF2EC` (`#232A26` = `12.87:1` PASS, `#49574F` = `6.67:1` PASS)
  - Citrus / Madu / Durian: Soft Apricot Cream `#F9EFE5` (`#232A26` = `12.94:1` PASS, `#5B4A42` = `7.39:1` PASS)
  - Sparkling Tonic: Soft Mint Sky `#E6F2F2` (`#232A26` = `12.82:1` PASS, `#425552` = `6.92:1` PASS)
- **Playful Bento Warung Stage (Soft Peach Milk):** `#F7ECE6` (`#232A26` = `12.65:1` PASS, `#5B4A42` = `7.23:1` PASS)
- **Warm Neutral Surface (Buttercream):** `#F3EDE2` (`#232A26` = `12.60:1` PASS)
- **Card & Swatch Surface:** `#FFFFFF` with `#E3DED5` whisper borders
- **Primary Actions:** Soft Eucalyptus `#356854` (`#FFFFFF` = `6.44:1` PASS), Soft Terracotta `#9A4E31` (`#FFFFFF` = `5.99:1` PASS), Espresso Capsule `#232A26` (`#FFFFFF` = `14.68:1` PASS)
- **Operational KDS Dark Mode:** `#111315` surface with `#F4F5F6` ink (`17.06:1` PASS) strictly for staff Barista & Kitchen displays.

## 2. Four UX Principles + Dribbble Customizer Patterns

1. **Unified Interface / Hub (`TableHubClient` + `HomeHubShell`):** Single calm workspace on `/` and `/m/[tableCode]` uniting `Racik Kopi`, `Racik Piring`, and `Menu (28)` with persistent table pill and floating pastel checkout bar.
2. **Playful Bento Customizer (Gm Shamim + Nixtio):**
   - Recessed Bento Warung Tray with side compartments for active sambal level and kerupuk/bawang crunch.
   - Real-time spring confirmation status pill directly under the live 3D glass and warung tray (`Siap diracik`, `Diaduk rata`, `Porsi Jumbo diaktifkan`).
   - Mini-circle active ingredient stack strip (`Isi gelasmu` / `Isi piringmu`) allowing 1-tap inspection or removal of optional layers.
   - Compact 4-column and 5-column visual swatch grids with circular corner checkmarks replacing dense text forms.
   - Nixtio-style floating spec pins around the 3D glass and visual photo category chips in `Menu (28)`.
3. **Feature Consolidation & Progressive Disclosure (`<details className="pastel-disclosure">`):**
   - Core recipe choices remain visible in 2 crisp visual swatch bento cards.
   - Precision sliders (`Atur Takaran Presisi`), Nixtio **Segmented Pastel Arc Gauge** (`PastelArcGauge`) + recipe naming, and optional egg/perkedel/kerupuk add-ons fold cleanly into native `<details>` accordions.
4. **Minimalist Design (Minimalisme):** High breathing room, short scannable labels, pill actions, and one primary focal stage per builder.

## 3. Real-Time 3D WebGL Photorealistic Coffee Engine (`CoffeeGlass3D.tsx`) & Tactile Interactions

- **7/5 Cinematic Studio Proportion:** 7-column interactive pastel hero stage with soft editorial backdrop watermark (`KOPI AREN`, `SOLAR CITRUS`, `SE-TRONG`, `CUMI PETE`) paired with a compact 5-column zero-scroll 3-tab Bento Inspector.
- **Borosilicate Tumbler & Stoneware Mug:** Procedural watertight `LatheGeometry` with outer wall, rolled lip, inner cavity, and thick optical crystal base punt rendered via `MeshPhysicalMaterial` (`transmission: 0.93`, `ior: 1.52`, `clearcoat: 1.0`) plus a custom Fresnel softbox rim sheen shader and procedural studio PMREM environment map with dark negative-fill studio flags.
- **Custom 3D GLSL Multi-Phase Liquid Shader:** 3D FBM marbling plumes for espresso-into-milk diffusion, 360-degree caramelized gula aren wall tiger-stripes, warm optical coffee-milk blending curve (zero grey desaturation), animated slosh & concentric pour ripples, and 3D hot latte art heart meniscus.
- **Interactive 3D Physics & Camera Presets:** 3 smooth cinematic camera angles (`Samping`, `Atas`, `Lapisan`), continuous `Tahan Tuang` (hold-to-pour metallic barista spout + color-matched espresso/milk/syrup/citrus streams), gravity-falling crystal ice cubes (`Jatuhkan Es`) with buoyant splash bounce & expanding 3D splash ring, orbiting 3D roasted coffee beans / citrus wheels / pandan leaves, 24 rising effervescent tonic bubbles, 140 instanced exterior dew micro-droplets, 3D bar spoon vortex stir (button or double-tap), and 360-degree drag orbit.
- **Playful Drag-and-Drop Bento Warung & Web Audio Foley:** 3D-tilting steaming banana-leaf bento tray accepting HTML5 drag-and-drop food swatch cards with parabolic toss-in animations, `Acak Barista` / `Acak Chef` choreographed surprise cascades, and toggleable Web Audio procedural cafe & warung foley (`src/lib/client/sound-fx.ts`).

## 4. R-31 Decision Ledger

- **Why Three.js 3D WebGL with custom GLSL fluid shader + Fresnel sheen?** User explicitly requested realistic glass & liquid plus 360-degree interactive 3D WebGL; procedural studio negative-fill lighting + 3D marbled FBM shaders achieve genuine glass depth while keeping initial page JS lean via `next/dynamic({ ssr: false })`.
- **Why Playful Bento Customizer (Gm Shamim + Nixtio) over stacked text forms?** Dribbble research across 15+ galleries showed visual swatch grids with corner checkmarks, recessed tray staging, live status confirmation pills, mini-circle ingredient stacks, and segmented pastel arc gauges make F&B customization immediately playful, scannable, and memorable.
