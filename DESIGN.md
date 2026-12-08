# Design Direction: TEGUK

## Identity & Design Read
- **Brand:** TEGUK (Kopi & Warung Tropis)
- **Logo:** Cap Lingkaran Botani & Biji Kopi (emblem bundar kontemporer dengan siluet biji kopi dan daun tropis, dipadukan wordmark bold `TEGUK`).
- **Design Read:** Website pemesanan meja QR dan studio racik interaktif komersial untuk kedai kopi dan warung Nusantara modern bergaya arsitektur industrial rumah kaca tropis, dipadukan konsol KDS gelap kontras tinggi untuk operasional dapur dan barista.
- **Dial:** ENERGY 3 / RHYTHM 2 / MOTION 3 (panggung interaktif tuang kopi fisika dan etalase lauk foto nyata sebagai fokus utama, tetap tenang pada area baca menu dan checkout).

## Palette (Industrial Rumah Kaca Tropis, WCAG AA Verified)
- **Core Base (Customer):** Gallery White `#F7F8F6`, Concrete Mist `#EEF1EC`, Pure Card `#FFFFFF`, Architectural Frame Border `#D8DDD6`.
- **Core Ink (Customer):** Deep Charcoal `#141715` (16.95:1 on `#F7F8F6`, 15.84:1 on `#EEF1EC`), Slate Umber `#4B534D` (7.46:1 on `#F7F8F6`, 6.97:1 on `#EEF1EC`).
- **Primary Brand Accent:** Deep Teak Leaf Green `#1B4D3E` (9.64:1 white text on accent; 9.05:1 accent text on `#F7F8F6`). Dipakai untuk CTA utama, tombol masuk meja, dan penanda aktif.
- **Warm Secondary Accent:** Teak Wood `#8C5225` (6.27:1 white text; 5.89:1 on `#F7F8F6`). Dipakai terukur untuk harga kopi, highlight kayu hangat, dan status persiapan.
- **Operational Alert:** Chili Red `#B42318` (6.57:1 with white) khusus level pedas tinggi, alergen, dan tiket terlambat.
- **KDS Operational Surface (R-21):** Matte Charcoal `#111315`, Card `#1B1F23`, Primary Text `#F4F5F6` (17.06:1), Secondary `#9CA3AF` (6.53:1), Amber `#F59E0B` with `#111315` ink (8.67:1).

## Typography (R-06)
- **Display / Brand Wordmark:** `Fraunces` (tajam dan berkarakter editorial untuk judul panggung dan nama racikan).
- **UI / Body / Prices / KDS:** `Plus Jakarta Sans` (dirancang di Indonesia, bersih pada layar ponsel, `tabular-nums` untuk nominal Rupiah dan timer KDS).

## Visual Craft & Motion Decisions (R-31)
- **Photography First:** Seluruh menu, hero arsitektur rumah kaca, dan etalase lauk memakai fotografi studio nyata beresolusi tinggi yang tersimpan lokal di `public/images/`.
- **Interactive Physics:** Studio Racik Kopi menggunakan canvas fisika tuang espresso, animasi marbling susu, kubus es mengapung, slider rasio 1:1, dan aksi Aduk Gelas. Etalase Warung Modern menata foto overhead lauk nyata ke atas piring daun pisang dengan animasi pegas.
- **Zero Simulation Framing:** Tidak ada label "simulasi", "uji coba", atau "demo" pada halaman publik pelanggan.
