# Design Direction: Kala Seduh & Dapur

## Identity & Design Read
- **Brand:** Kala Seduh & Dapur (Nusantara Modern Coffee & Eatery)
- **Design Read:** Mobile-first dine-in ordering web app and dual-station F&B operations console for guests and staff of a Nusantara modern coffee shop and kitchen, crafted in a warm artisanal ceramic editorial style (customer) and high-contrast matte charcoal telemetry (KDS).
- **Dial:** ENERGY 2 / RHYTHM 2 / MOTION 2

## Palette (WCAG AA Verified via contrast-check.py)
- **Core Base (Customer):** Warm Cream `#FAF6F0` and Stone Ceramic `#EFE8DC` (warm daylight legibility inside cafes; enhances coffee amber and Nusantara dish hues).
- **Core Ink (Customer):** Espresso Dark `#1E1611` (16.56:1 on `#FAF6F0`, 14.64:1 on `#EFE8DC`), Roasted Umber `#5C4D42` (7.52:1 on `#FAF6F0`, 6.65:1 on `#EFE8DC`), Muted Caption `#7A6A5E` (4.82:1 on `#FAF6F0`).
- **Deliberate Single Accent:** Gula Aren Terracotta `#A84A14` (5.75:1 white text on accent; 5.34:1 accent text on `#FAF6F0`; hover `#9A3412` at 7.31:1). Reserved strictly for primary CTAs, active recipe step markers, and selected choice highlights.
- **Operational Semantics:** Daun Jeruk `#245B3F` (7.94:1 with white, paid/ready states only) and Cabai `#B42318` (6.57:1 with white, spice alerts, allergy callouts, and KDS late timers only).
- **KDS Operational Surface (Domain-justified dark mode, R-21):** Matte Charcoal `#111315`, Card `#1B1F23`, Primary Text `#F4F5F6` (17.06:1 / 15.19:1), Secondary Text `#9CA3AF` (6.53:1), Amber Warning `#F59E0B` with `#111315` ink (8.67:1). Chosen so kitchen/barista tablets remain legible from 1.5m under bright kitchen lighting without glare.

## Typography (R-06)
- **Display / Recipe Titles:** `Fraunces` (warm soft-serif optical character rooted in artisanal coffee packaging and editorial menus).
- **UI / Body / Prices / KDS:** `Plus Jakarta Sans` (Indonesian typographic craft, crisp readability on mid-range mobile screens, `tabular-nums` for Rupiah totals and KDS timers).

## Visual Craft & Motion Decisions (R-31)
- **Logo:** Clean `Kala Seduh & Dapur` wordmark paired with a minimal geometric cup-and-bowl seal mark (user-approved in R-23).
- **Icons & Illustrations:** Bespoke inline 2D SVG icons and layered culinary visualizers (cutaway coffee vessel + top-down ceramic bowl) so every catalog card and builder canvas shares one unified hand-crafted visual language and loads instantly over cafe 4G/Wi-Fi.
- **Radius & Elevation:** Deliberate hierarchy (`14px` cards, `10px` inputs/buttons, `999px` only for compact filter chips and live status badges); flat ceramic surfaces with 1px warm borders (`#E2D7C8`), reserving subtle elevation shadow strictly for sticky bottom checkout bars and modal dialogs.
- **Motion:** Functional state feedback only: liquid level fill, ingredient placement spring, and step crossfade in Lab Racik. Zero endless ambient loops; full `prefers-reduced-motion` support.
