# TEGUK (Kopi & Warung Tropis)

Platform pemesanan QR meja dan konsol operasional full-stack untuk kedai kopi dan warung Nusantara modern bergaya arsitektur rumah kaca tropis, dilengkapi **Barista Pour Studio** (kanvas fisika tuang espresso, slider rasio 1:1, dan aksi aduk gelas) serta **Etalase Warung Modern** (susun piring prasmanan dengan fotografi lauk nyata).

## Fitur Utama
- **Katalog Menu Lengkap (28 Menu):** Seri Kopi Susu, Seri Oat & Coldbrew, Bukan Kopi & Mocktail, Warung Nasi Merem Melek & Mie, serta Cemilan Teman Ngopi, lengkap dengan fotografi produk lokal di `public/images/`.
- **Barista Pour Studio (`/m/[tableCode]/racik-kopi`):** Kanvas 60fps tuang espresso dari spout, kubus es mengapung, Coffee Jelly, Sea Salt Cold Foam, slider rasio susu/manis/shot, tombol Aduk Gelas, Taste Profile Radar, dan Kartu Resep tersimpan.
- **Etalase Warung Modern (`/m/[tableCode]/racik-mangkuk`):** Piring keramik beralas daun pisang dengan foto overhead lauk Nusantara nyata, porsi Reguler/Jumbo, level pedas 0 sampai 3, dan profil rasa.
- **QRIS Payment Adapter & Live Tracker:** QRIS dinamis dengan countdown, unduh QR, fallback polling, webhook Midtrans Core API (`SHA-512`), opsi Bayar di Kasir, serta tracker status real-time per station (Barista & Kitchen) via SSE.
- **Operasional Staf (`/staff`):** Login PIN berbasis peran, Konsol Kasir & Floor, KDS Barista, KDS Kitchen, dan Panel Admin + Generator QR Meja dengan rotasi token HMAC.

## Menjalankan Lokal

```bash
npm install
npm run db:setup
npm run dev
```

Buka `http://localhost:3000`. Akses portal staf melalui `/staff` dengan PIN bawaan lokal: Admin (`1111`), Kasir (`2222`), Barista (`3333`), Kitchen (`4444`).
