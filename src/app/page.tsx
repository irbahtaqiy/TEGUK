import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildTableMenuPath, generateTableToken } from "@/lib/table-token";
import { formatRupiah } from "@/lib/format";
import { KalaLogo } from "@/components/icons/KalaIcons";
import { HomeTablePicker } from "@/components/customer/HomeTablePicker";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [tables, allItems] = await Promise.all([
    prisma.diningTable.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
    }),
    prisma.menuItem.findMany({
      where: { isAvailable: true },
      include: { category: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const tableLinks = tables.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    area: t.area,
    seats: t.seats,
    menuPath: buildTableMenuPath(t.code, t.tokenSecret, t.tokenVersion),
  }));

  const defaultTable = tables[0];
  const defaultToken = defaultTable
    ? generateTableToken(
        defaultTable.code,
        defaultTable.tokenSecret,
        defaultTable.tokenVersion
      )
    : "";
  const defaultCode = defaultTable?.code || "M-01";
  const defaultMenuPath = tableLinks[0]?.menuPath || "/";
  const coffeeStudioPath = `/m/${encodeURIComponent(defaultCode)}/racik-kopi?t=${encodeURIComponent(defaultToken)}`;
  const warungStudioPath = `/m/${encodeURIComponent(defaultCode)}/racik-mangkuk?t=${encodeURIComponent(defaultToken)}`;

  const drinkBoard = allItems
    .filter(
      (i) =>
        i.category.slug === "seri-kopi-teguk" || i.category.slug === "seri-nabati"
    )
    .slice(0, 5);
  const warungBoard = allItems
    .filter(
      (i) =>
        i.category.slug === "warung-utama" ||
        i.category.slug === "cemilan-teman-ngopi"
    )
    .slice(0, 5);

  const zoneCounts = [
    {
      name: "Rumah Kaca",
      detail: "Cahaya alami penuh, cocok untuk kerja santai dan ngopi pagi.",
      tables: tables.filter((t) => t.area === "Rumah Kaca").length,
    },
    {
      name: "Kebun Jati",
      detail: "Meja teduh terbuka di bawah kanopi jati untuk rombongan.",
      tables: tables.filter((t) => t.area === "Kebun Jati").length,
    },
    {
      name: "Barista Bar",
      detail: "Slow bar langsung di depan mesin espresso dan seduh manual V60.",
      tables: tables.filter((t) => t.area === "Barista Bar").length,
    },
  ];

  return (
    <div id="top" className="min-h-dvh bg-[#EFEBE3] text-[#181A17]">
      {/* Architectural Opaque Header aligned cleanly on the 1240px wrap */}
      <header className="sticky top-0 z-30 border-b border-[#CFC8BA] bg-[#EFEBE3]">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href="#top" aria-label="Beranda TEGUK">
            <KalaLogo />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-4 sm:gap-7"
          >
            <a
              href="#studio-racik"
              className="nav-link-draw hidden min-h-11 items-center text-sm font-medium text-[#181A17] md:inline-flex"
            >
              Studio Racik
            </a>
            <a
              href="#daftar-menu"
              className="nav-link-draw hidden min-h-11 items-center text-sm font-medium text-[#181A17] md:inline-flex"
            >
              Daftar Menu
            </a>
            <a
              href="#kunjungan"
              className="nav-link-draw hidden min-h-11 items-center text-sm font-medium text-[#181A17] lg:inline-flex"
            >
              Lokasi
            </a>
            <HomeTablePicker tables={tableLinks} variant="nav" />
          </nav>
        </div>
      </header>

      <main>
        {/* Screen 1: Full-Viewport Architectural Place Hero (nothing peeking below the fold) */}
        <section className="flex min-h-[calc(100svh-72px)] flex-col justify-between">
          <div className="hero-wave-photo w-full overflow-hidden border-b border-[#CFC8BA] bg-[#E3DDD2]">
            <img
              src="/images/hero-glasshouse.jpg"
              alt="Paviliun rumah kaca industrial TEGUK dikelilingi rimbun pohon jati"
              width={1600}
              height={900}
              fetchPriority="high"
              className="h-[44svh] w-full object-cover object-center sm:h-[52svh] lg:h-[57svh]"
            />
          </div>

          <div className="mx-auto w-full max-w-[1240px] px-5 py-7 sm:px-8 sm:py-9 lg:py-10">
            <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="hero-wave-lead lg:col-span-7">
                <h1 className="font-display text-[clamp(2.1rem,4.7vw,3.85rem)] font-medium leading-[1.03] tracking-[-0.035em] text-[#181A17]">
                  Rumah kaca kopi dan etalase warung di bawah jati.
                </h1>
              </div>

              <div className="hero-wave-support flex flex-col items-start gap-5 lg:col-span-5">
                <p className="max-w-md text-base leading-[1.58] text-[#4B4F48]">
                  Buka setiap hari 07.00 - 23.00 WIB di Pajajaran Indah, Bogor.
                  Racik takaran kopi sendiri, susun piring lauk Nusantara, lalu
                  bayar QRIS langsung dari meja.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <HomeTablePicker tables={tableLinks} variant="hero" />
                  <Link
                    href={coffeeStudioPath}
                    className="nav-link-draw inline-flex min-h-11 items-center text-sm font-semibold text-[#181A17]"
                  >
                    Buka Barista Studio
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Committed Deep Teak Canopy Band - Asymmetric Interactive Craft Showcase */}
        <section
          id="studio-racik"
          className="dark-surface scroll-mt-16 bg-[#162922] py-16 text-[#EFEBE3] sm:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="grid grid-cols-1 items-end gap-6 border-b border-[#EFEBE3]/15 pb-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="font-display text-[clamp(1.9rem,4vw,3.1rem)] font-medium leading-[1.06] text-[#EFEBE3]">
                  Dua meja racik, langsung dari ponsel Anda.
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-base leading-relaxed text-[#C4D0C7]">
                  Atur komposisi espresso, susu nabati, gula aren, hingga lauk
                  prasmanan hangat dengan pratinjau visual sebelum tiket dikirim
                  ke bar dan dapur.
                </p>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-8">
              {/* Asymmetric Lead Left: Tall 4:5 Barista Pour Studio */}
              <div className="flex flex-col lg:col-span-6">
                <Link
                  href={coffeeStudioPath}
                  className="photo-zoom-frame block overflow-hidden bg-[#0F1D18]"
                >
                  <img
                    src="/images/menu/kopi-setrong-jelly.jpg"
                    alt="Es Kopi Se-trong berlapis coffee jelly di atas meja kayu Barista Pour Studio"
                    width={640}
                    height={760}
                    loading="lazy"
                    className="aspect-[5/6] w-full object-cover"
                  />
                </Link>

                <div className="mt-6 flex flex-col items-start">
                  <div className="flex w-full items-baseline justify-between gap-4 border-b border-[#EFEBE3]/15 pb-3">
                    <h3 className="font-display text-2xl font-medium text-[#EFEBE3]">
                      Barista Pour Studio
                    </h3>
                    <span className="font-mono-spec text-xs text-[#E8B87E]">
                      BARISTA STATION
                    </span>
                  </div>

                  <p className="mt-3 text-base leading-relaxed text-[#C4D0C7]">
                    Geser kekuatan 1 sampai 3 shot espresso, pilih susu segar,
                    oat almond nabati, atau perasan jeruk coldbrew, lalu usap
                    gelas untuk mengaduk lapisan secara langsung.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2 font-mono-spec text-xs text-[#EFEBE3]/90">
                    <span className="border border-[#EFEBE3]/20 px-2.5 py-1">
                      1-3 Shot Espresso
                    </span>
                    <span className="border border-[#EFEBE3]/20 px-2.5 py-1">
                      Oat Almond &amp; Coldbrew
                    </span>
                    <span className="border border-[#EFEBE3]/20 px-2.5 py-1">
                      Coffee Jelly
                    </span>
                  </div>

                  <Link
                    href={coffeeStudioPath}
                    className="press-tactile mt-6 inline-flex min-h-12 items-center rounded-[6px] bg-[#EFEBE3] px-5 text-sm font-semibold text-[#162922] hover:bg-[#E3DDD2]"
                  >
                    Buka Barista Studio
                  </Link>
                </div>
              </div>

              {/* Asymmetric Offset Right: Warung Etalase Modern */}
              <div className="flex flex-col lg:col-span-6 lg:pt-20">
                <Link
                  href={warungStudioPath}
                  className="photo-zoom-frame block overflow-hidden bg-[#0F1D18]"
                >
                  <img
                    src="/images/lauk/macro-oseng-mercon.jpg"
                    alt="Oseng daging mercon cabai rawit dari Etalase Warung Modern TEGUK"
                    width={640}
                    height={520}
                    loading="lazy"
                    className="aspect-[6/5] w-full object-cover"
                  />
                </Link>

                <div className="mt-6 flex flex-col items-start">
                  <div className="flex w-full items-baseline justify-between gap-4 border-b border-[#EFEBE3]/15 pb-3">
                    <h3 className="font-display text-2xl font-medium text-[#EFEBE3]">
                      Etalase Warung Modern
                    </h3>
                    <span className="font-mono-spec text-xs text-[#E8B87E]">
                      KITCHEN STATION
                    </span>
                  </div>

                  <p className="mt-3 text-base leading-relaxed text-[#C4D0C7]">
                    Susun piring daun pisang Anda sendiri dari nampan etalase
                    hangat: nasi daun jeruk atau nasi merem melek, cumi asin
                    pete, ayam lengkuas, jukut goreng, telur krispi, dan sambal
                    korek.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2 font-mono-spec text-xs text-[#EFEBE3]/90">
                    <span className="border border-[#EFEBE3]/20 px-2.5 py-1">
                      Piring Daun Pisang
                    </span>
                    <span className="border border-[#EFEBE3]/20 px-2.5 py-1">
                      Reguler &amp; Jumbo
                    </span>
                    <span className="border border-[#EFEBE3]/20 px-2.5 py-1">
                      Level Pedas 0-3
                    </span>
                  </div>

                  <Link
                    href={warungStudioPath}
                    className="press-tactile mt-6 inline-flex min-h-12 items-center rounded-[6px] border border-[#EFEBE3]/40 bg-transparent px-5 text-sm font-semibold text-[#EFEBE3] hover:border-[#EFEBE3] hover:bg-[#EFEBE3]/10"
                  >
                    Buka Etalase Warung
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 3: The Offer - Editorial Ruled Menu Book + Asymmetric Photo Trio */}
        <section
          id="daftar-menu"
          className="scroll-mt-16 bg-[#EFEBE3] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2 className="font-display text-[clamp(1.9rem,3.8vw,3rem)] font-medium leading-[1.06] text-[#181A17]">
                Dari bar seduh dan dapur warung.
              </h2>
              <Link
                href={defaultMenuPath}
                className="nav-link-draw inline-flex min-h-11 items-center text-sm font-semibold text-[#1B4D3E]"
              >
                Lihat seluruh {allItems.length} menu di meja
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-10">
              {/* Left 6 cols: Authentic Ruled Typographic Menu Sheet */}
              <div className="space-y-10 lg:col-span-6">
                <div>
                  <h3 className="font-mono-spec text-xs font-medium uppercase tracking-[0.12em] text-[#4B4F48]">
                    Seri Kopi &amp; Oat
                  </h3>
                  <ul className="mt-3 divide-y divide-[#CFC8BA] border-y border-[#CFC8BA]">
                    {drinkBoard.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={defaultMenuPath}
                          className="group flex items-baseline justify-between gap-4 py-4 transition-colors hover:bg-[#E3DDD2]/45"
                        >
                          <div className="min-w-0">
                            <span className="block text-base font-semibold text-[#181A17] group-hover:text-[#1B4D3E]">
                              {item.name}
                            </span>
                            <span className="mt-0.5 block text-sm leading-snug text-[#4B4F48]">
                              {item.description}
                            </span>
                          </div>
                          <span className="font-mono-spec shrink-0 text-sm font-medium text-[#8B4519]">
                            {formatRupiah(item.basePrice)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-mono-spec text-xs font-medium uppercase tracking-[0.12em] text-[#4B4F48]">
                    Warung Nasi &amp; Teman Ngopi
                  </h3>
                  <ul className="mt-3 divide-y divide-[#CFC8BA] border-y border-[#CFC8BA]">
                    {warungBoard.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={defaultMenuPath}
                          className="group flex items-baseline justify-between gap-4 py-4 transition-colors hover:bg-[#E3DDD2]/45"
                        >
                          <div className="min-w-0">
                            <span className="block text-base font-semibold text-[#181A17] group-hover:text-[#1B4D3E]">
                              {item.name}
                            </span>
                            <span className="mt-0.5 block text-sm leading-snug text-[#4B4F48]">
                              {item.description}
                            </span>
                          </div>
                          <span className="font-mono-spec shrink-0 text-sm font-medium text-[#8B4519]">
                            {formatRupiah(item.basePrice)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right 6 cols: Uncaptioned Editorial Photo Trio (sharp architectural frames) */}
              <div className="grid grid-cols-2 gap-4 lg:col-span-6 lg:content-start">
                <Link
                  href={defaultMenuPath}
                  className="photo-zoom-frame col-span-2 block overflow-hidden bg-[#E3DDD2]"
                >
                  <img
                    src="/images/menu/es-kopi-aren.jpg"
                    alt="Es Kopi Teguk gula aren organik disajikan di meja kayu rumah kaca"
                    width={640}
                    height={460}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </Link>
                <Link
                  href={defaultMenuPath}
                  className="photo-zoom-frame block overflow-hidden bg-[#E3DDD2]"
                >
                  <img
                    src="/images/menu/nasi-merem-melek.jpg"
                    alt="Nasi Merem Melek hangat dengan telur mata sapi dan sambal korek"
                    width={360}
                    height={360}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </Link>
                <Link
                  href={defaultMenuPath}
                  className="photo-zoom-frame block overflow-hidden bg-[#E3DDD2]"
                >
                  <img
                    src="/images/menu/kopi-jeruk-coldbrew.jpg"
                    alt="Kopi Jeruk Coldbrew berlapis jeruk segar dingin"
                    width={360}
                    height={360}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 4: Architectural Visit Moment on Sunlit Concrete */}
        <section
          id="kunjungan"
          className="scroll-mt-16 border-t border-[#CFC8BA] bg-[#E3DDD2] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <h2 className="sr-only">Lokasi dan area duduk TEGUK</h2>
            <p className="font-display text-[clamp(2.3rem,6vw,5rem)] font-medium leading-[0.98] tracking-[-0.04em] text-[#181A17]">
              Pajajaran Indah, Bogor.
            </p>

            <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#181A17]/15 pt-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <dl className="space-y-4 text-base">
                  <div className="flex justify-between border-b border-[#181A17]/15 pb-3">
                    <dt className="text-[#4B4F48]">Senin - Minggu</dt>
                    <dd className="font-mono-spec font-medium text-[#181A17]">
                      07.00 - 23.00 WIB
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-[#181A17]/15 pb-3">
                    <dt className="text-[#4B4F48]">Pembayaran Meja</dt>
                    <dd className="font-medium text-[#181A17]">
                      QRIS Dinamis &amp; Kasir
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-[#181A17]/15 pb-3">
                    <dt className="text-[#4B4F48]">Total Meja Aktif</dt>
                    <dd className="font-mono-spec font-medium text-[#181A17]">
                      {tables.length} Meja QR
                    </dd>
                  </div>
                </dl>

                <div className="mt-7">
                  <HomeTablePicker tables={tableLinks} variant="hero" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
                {zoneCounts.map((zone) => (
                  <div
                    key={zone.name}
                    className="flex flex-col justify-between border-t border-[#181A17]/20 pt-4"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-medium text-[#181A17]">
                          {zone.name}
                        </h3>
                        <span className="font-mono-spec text-xs text-[#8B4519]">
                          {zone.tables} meja
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#4B4F48]">
                        {zone.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Architectural Monumental Closing Footer */}
      <footer className="dark-surface bg-[#162922] pt-12 pb-8 text-[#EFEBE3]">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[#EFEBE3]/15 pb-8 sm:flex-row sm:items-center">
            <KalaLogo inverted />
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <Link
                href={defaultMenuPath}
                className="nav-link-draw text-[#EFEBE3]"
              >
                Menu Meja
              </Link>
              <Link
                href={coffeeStudioPath}
                className="nav-link-draw text-[#EFEBE3]"
              >
                Barista Studio
              </Link>
              <Link
                href={warungStudioPath}
                className="nav-link-draw text-[#EFEBE3]"
              >
                Etalase Warung
              </Link>
              <Link
                href="/staff"
                className="nav-link-draw text-[#C4D0C7] hover:text-[#EFEBE3]"
              >
                Portal Staf
              </Link>
            </div>
          </div>

          <div className="overflow-hidden pt-6">
            <p
              aria-hidden="true"
              className="font-display select-none text-[clamp(4.4rem,16vw,13.5rem)] font-medium leading-[0.84] tracking-[-0.05em] text-[#EFEBE3]/90"
            >
              TEGUK
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
