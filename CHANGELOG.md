# Changelog — TEGUK

Semua perubahan penting di proyek ini dicatat di file ini.
Disusun 2026-12-09 dari 12 commit repo ini (semua tanggal 2026-12-08)
dan dari README.md.

## [1.0.0] - 2026-12-08

Versi 1.0.0 sesuai `package.json`.

### Ditambahkan

- MVP Kala Seduh & Dapur: Lab Racik interaktif, QRIS Payment Adapter,
  dan KDS dual-station (Barista & Kitchen).
- Pemesanan QR meja untuk kedai kopi dan warung Nusantara.
- Katalog menu 28 menu: Seri Kopi Susu, Seri Oat & Coldbrew,
  Bukan Kopi & Mocktail, Warung Nasi Merem Melek & Mie,
  serta Cemilan Teman Ngopi, dengan fotografi produk di `public/images/`.
- Barista Pour Studio (`/m/[tableCode]/racik-kopi`): kanvas 60fps tuang
  espresso, kubus es mengapung, Coffee Jelly, Sea Salt Cold Foam,
  slider rasio susu/manis/shot, tombol Aduk Gelas, Taste Profile Radar,
  dan Kartu Resep tersimpan.
- Etalase Warung Modern (`/m/[tableCode]/racik-mangkuk`): piring keramik
  beralas daun pisang, foto overhead lauk Nusantara, porsi Reguler/Jumbo,
  level pedas 0 sampai 3, dan profil rasa.
- QRIS Payment Adapter & Live Tracker: QRIS dinamis dengan countdown,
  unduh QR, fallback polling, webhook Midtrans Core API (SHA-512),
  opsi Bayar di Kasir, dan tracker status real-time per station via SSE.
- Operasional staf (`/staff`): login PIN berbasis peran, Konsol Kasir
  & Floor, KDS Barista, KDS Kitchen, Panel Admin, dan Generator QR Meja
  dengan rotasi token HMAC.
- Studio 3D interaktif: gelas kopi Three.js WebGL, hold-to-pour,
  ice splash, drag-drop warung tray, Web Audio foley, serta
  split-viewport studio untuk mobile.
- Desain ulang tampilan: arsitektur editorial dan studio bar gelap,
  lalu soft pastel minimalist unified hub, lalu Dribbble Playful Bento
  Customizer dengan gelas 3D fotorealistik.
- Penemuan menu interaktif, smart pairings, dan perbaikan UX modal/staf.
- Builders dengan gelas 3D dan piring keramik kosong untuk layering bebas.
- Perbaikan 8 bug builder serta peningkatan tactile feedback dan
  visual craft mobile.
- Redesign desktop jadi dreamy pastel OS world interaktif terinspirasi
  @online.by.annie, lalu dibangun penuh: dreamy cloud portal, tombol
  bubble 3D, jendela OS retro pastel, dan cafe dock.
