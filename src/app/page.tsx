import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildTableMenuPath } from "@/lib/table-token";
import {
  BowlIcon,
  CoffeeCupIcon,
  KalaLogo,
  MenuIllustration,
  QrCodeIcon,
} from "@/components/icons/KalaIcons";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const tables = await prisma.diningTable.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
  });

  const areas = Array.from(new Set(tables.map((t) => t.area)));
  const firstTable = tables[0];
  const firstPath = firstTable
    ? buildTableMenuPath(firstTable.code, firstTable.tokenSecret, firstTable.tokenVersion)
    : "/m/M-01";

  return (
    <div className="min-h-dvh bg-[#FAF6F0] text-[#1E1611]">
      <header className="border-b border-[#E2D7C8] bg-[#FAF6F0]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <KalaLogo />
          <nav aria-label="Navigasi utama" className="flex items-center gap-2 sm:gap-3">
            <a
              href="#pilih-meja"
              className="inline-flex min-h-11 items-center rounded-[10px] px-3.5 text-sm font-semibold text-[#1E1611] transition-colors hover:bg-[#EFE8DC]"
            >
              Simulasi QR Meja
            </a>
            <Link
              href="/staff"
              className="inline-flex min-h-11 items-center rounded-[10px] border border-[#D6C8B6] bg-white px-4 text-sm font-semibold text-[#1E1611] transition-colors hover:bg-[#EFE8DC]"
            >
              Portal Staf
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {/* Asymmetric hero anchored around actual product action */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h1 className="font-display text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[1.08] tracking-tight text-[#1E1611]">
              Pesan dari meja, racik kopi dan mangkuk Nusantara sesuai selera Anda.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5C4D42]">
              Pengunjung scan QR di meja, meracik takaran espresso, susu, dan mangkuk lauk
              secara visual, lalu bayar via QRIS atau di kasir. Tiket pesanan terpecah otomatis
              ke layar Barista dan Dapur secara real-time.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={firstPath}
                className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-[#A84A14] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A3412] active:bg-[#7C2D12]"
              >
                <QrCodeIcon className="h-5 w-5" />
                <span>Masuk sebagai Meja 01</span>
              </Link>
              <Link
                href="/staff"
                className="inline-flex min-h-12 items-center rounded-[10px] border border-[#C9B8A3] bg-white px-5 py-3 text-sm font-semibold text-[#1E1611] transition-colors hover:bg-[#EFE8DC]"
              >
                Buka Konsol Kasir &amp; KDS
              </Link>
            </div>
          </div>

          {/* Product craft preview panel */}
          <div className="lg:col-span-5">
            <div className="rounded-[16px] border border-[#E2D7C8] bg-[#EFE8DC] p-5">
              <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-[14px] border border-[#E2D7C8] bg-[#FAF6F0] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#A84A14]">
                    <CoffeeCupIcon className="h-4 w-4" />
                    <span>Lab Racik Kopi</span>
                  </div>
                  <div className="mt-3 flex justify-center">
                    <MenuIllustration visualKey="coffee-aren" className="h-24 w-24" />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#5C4D42]">
                    Atur biji, jumlah shot, susu, gula aren, dan lihat profil rasa langsung di gelas.
                  </p>
                </div>

                <div className="rounded-[14px] border border-[#E2D7C8] bg-[#FAF6F0] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#245B3F]">
                    <BowlIcon className="h-4 w-4" />
                    <span>Lab Racik Mangkuk</span>
                  </div>
                  <div className="mt-3 flex justify-center">
                    <MenuIllustration visualKey="bowl-matah" className="h-24 w-24" />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#5C4D42]">
                    Susun nasi atau bakmi, lauk, sambal, level pedas, dan topping kriuk di mangkuk.
                  </p>
                </div>
              </div>

              <div className="mt-3.5 rounded-[12px] border border-[#E2D7C8] bg-white px-4 py-3 text-xs text-[#5C4D42]">
                Setiap tautan meja memakai signed token HMAC yang dapat dirotasi sewaktu-waktu
                dari halaman Admin untuk mencegah pesanan fiktif dari luar kedai.
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Table QR Simulator */}
        <section
          id="pilih-meja"
          className="mt-14 scroll-mt-6 border-t border-[#E2D7C8] pt-10"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1E1611] sm:text-3xl">
                Pilih Meja untuk Uji Coba Scan QR
              </h2>
              <p className="mt-1.5 text-sm text-[#5C4D42]">
                Setiap kartu membuka sesi meja nyata lengkap dengan token QR terverifikasi.
              </p>
            </div>
            <p className="text-xs font-medium text-[#5C4D42]">
              Total {tables.length} meja aktif terdaftar di database
            </p>
          </div>

          <div className="mt-6 space-y-6">
            {areas.map((area) => {
              const areaTables = tables.filter((t) => t.area === area);
              return (
                <div key={area}>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C4D42]">
                    Area {area}
                  </h3>
                  <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {areaTables.map((t) => (
                      <Link
                        key={t.id}
                        href={buildTableMenuPath(t.code, t.tokenSecret, t.tokenVersion)}
                        className="group flex min-h-24 flex-col justify-between rounded-[14px] border border-[#E2D7C8] bg-white p-4 transition-colors hover:border-[#A84A14] hover:bg-[#F6E7DC]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg font-semibold text-[#1E1611]">
                            {t.code}
                          </span>
                          <QrCodeIcon className="h-4 w-4 text-[#7A6A5E] group-hover:text-[#A84A14]" />
                        </div>
                        <div className="mt-2">
                          <p className="text-xs font-semibold text-[#1E1611]">{t.name}</p>
                          <p className="text-[11px] text-[#5C4D42]">
                            Kapasitas {t.seats} kursi
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Staff Operations Access Strip */}
        <section className="mt-14 rounded-[16px] border border-[#2E343B] bg-[#111315] p-6 text-[#F4F5F6] sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold text-[#F4F5F6]">
                Konsol Operasional Staf &amp; Dual-Station KDS
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                Gunakan PIN staf bawaan lokal untuk menguji alur penuh: Admin (1111), Kasir
                (2222), KDS Barista (3333), dan KDS Kitchen (4444).
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/staff"
                className="inline-flex min-h-12 items-center rounded-[10px] bg-[#F59E0B] px-5 py-3 text-sm font-semibold text-[#111315] transition-colors hover:bg-[#D97706]"
              >
                Masuk Portal Staf
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2D7C8] bg-[#EFE8DC] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 text-xs text-[#5C4D42] sm:flex-row sm:items-center sm:px-6">
          <span>Kala Seduh &amp; Dapur · MVP Sistem Pemesanan QR Meja &amp; Lab Racik</span>
          <span>Pembayaran QRIS Adapter (Simulasi Lokal &amp; Midtrans Core API)</span>
        </div>
      </footer>
    </div>
  );
}
