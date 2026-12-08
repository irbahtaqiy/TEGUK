# Kala Seduh & Dapur

Sistem pemesanan QR meja berbasis web (PWA) dan konsol operasional untuk kedai kopi sekaligus restoran Nusantara modern, dilengkapi **Lab Racik Kopi** dan **Lab Racik Mangkuk Nusantara** berbasis visual 2D SVG interaktif.

## Menjalankan Lokal

```bash
npm install
npm run db:setup
npm run dev
```

Buka `http://localhost:3000`. Pilih meja dari beranda untuk simulasi scan QR, atau masuk ke `/staff` untuk konsol operasional.

## PIN Staf Bawaan (Pengujian Lokal)

- **Admin / Pemilik (`/staff/admin`):** `1111`
- **Kasir & Floor (`/staff/cashier`):** `2222`
- **KDS Barista (`/staff/kds/barista`):** `3333`
- **KDS Kitchen (`/staff/kds/kitchen`):** `4444`

## Mengaktifkan Midtrans Core API QRIS

Secara default `.env` menggunakan `PAYMENT_PROVIDER="MOCK_QRIS"` agar seluruh alur QRIS, settlement, dan tiket KDS dapat diuji lokal tanpa akun payment gateway. Untuk beralih ke Midtrans Sandbox atau Produksi:

1. Isi `PAYMENT_PROVIDER="MIDTRANS_CORE"` dan `MIDTRANS_SERVER_KEY="SB-Mid-server-..."` di `.env`.
2. Atur `MIDTRANS_IS_PRODUCTION="false"` untuk sandbox atau `"true"` untuk produksi.
3. Arahkan Payment Notification URL di dashboard Midtrans ke `POST /api/webhooks/midtrans`.

## Migrasi Database ke PostgreSQL

Ubah `provider = "postgresql"` pada `prisma/schema.prisma`, arahkan `DATABASE_URL` ke PostgreSQL, lalu jalankan `npx prisma db push && npm run db:seed`.
