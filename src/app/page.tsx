import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildTableMenuPath, generateTableToken } from "@/lib/table-token";
import { formatRupiah } from "@/lib/format";
import {
  BowlIcon,
  CoffeeCupIcon,
  KalaLogo,
} from "@/components/icons/KalaIcons";
import { HomeTablePicker } from "@/components/customer/HomeTablePicker";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [tables, featuredItems] = await Promise.all([
    prisma.diningTable.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
    }),
    prisma.menuItem.findMany({
      where: { isAvailable: true },
      include: { category: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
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
  const coffeeStudioPath = `/m/${encodeURIComponent(defaultCode)}/racik-kopi?t=${encodeURIComponent(defaultToken)}`;
  const warungStudioPath = `/m/${encodeURIComponent(defaultCode)}/racik-mangkuk?t=${encodeURIComponent(defaultToken)}`;

  return (
    <div className="min-h-dvh bg-[#F7F8F6] text-[#141715]">
      <header className="sticky top-0 z-30 border-b border-[#D8DDD6] bg-[#F7F8F6]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/">
            <KalaLogo />
          </Link>
          <nav aria-label="Navigasi utama" className="flex items-center gap-2 sm:gap-4">
            <a
              href="#racik-studio"
              className="hidden min-h-11 items-center px-2 text-sm font-semibold text-[#141715] hover:text-[#1B4D3E] md:inline-flex"
            >
              Studio Racik
            </a>
            <a
              href="#menu-pilihan"
              className="hidden min-h-11 items-center px-2 text-sm font-semibold text-[#141715] hover:text-[#1B4D3E] md:inline-flex"
            >
              Menu Pilihan
            </a>
            <HomeTablePicker tables={tableLinks} variant="nav" />
          </nav>
        </div>
      </header>

      <main>
        {/* Architectural Glass-House Full Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4D3E]">
                Rumah Kaca &amp; Kebun Jati · Buka 07.00 - 23.00 WIB
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.1rem,4.8vw,3.5rem)] font-semibold leading-[1.06] tracking-tight text-[#141715]">
                Ngopi di bawah jati, racik sendiri kopi dan lauk Nusantara Anda.
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-[#4B534D]">
                Scan QR di meja Anda untuk memesan seri kopi susu, minuman nabati oat-almond,
                hingga etalase lauk warung hangat tanpa antre di kasir.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <HomeTablePicker tables={tableLinks} variant="hero" />
                <Link
                  href={coffeeStudioPath}
                  className="inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-[#141715] bg-white px-5 py-3 text-sm font-semibold text-[#141715] transition-colors hover:bg-[#EEF1EC]"
                >
                  <CoffeeCupIcon className="h-4 w-4 text-[#8C5225]" />
                  <span>Coba Barista Studio</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[20px] border border-[#D8DDD6] bg-[#EEF1EC]">
                <img
                  src="/images/hero-glasshouse.jpg"
                  alt="Suasana rumah kaca industrial tropis TEGUK di tengah rimbun pohon jati"
                  width={1200}
                  height={675}
                  fetchPriority="high"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Dual Interactive Craft Studios Showcase */}
        <section
          id="racik-studio"
          className="scroll-mt-20 border-y border-[#D8DDD6] bg-[#EEF1EC] py-12 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold text-[#141715] sm:text-3xl">
                Racik Langsung dari Meja Anda
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B534D]">
                Setiap gelas kopi dan piring warung dapat disusun sesuai selera dengan pratinjau
                langsung sebelum diteruskan ke bar dan dapur.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Barista Studio Card */}
              <article className="overflow-hidden rounded-[18px] border border-[#D8DDD6] bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <img
                      src="/images/menu/es-kopi-aren.jpg"
                      alt="Es Kopi Susu Gula Aren berlapis dari Barista Pour Studio"
                      width={400}
                      height={400}
                      loading="lazy"
                      className="h-56 w-full object-cover sm:h-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:col-span-7">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C5225]">
                        <CoffeeCupIcon className="h-4 w-4" />
                        <span>Barista Pour Studio</span>
                      </span>
                      <h3 className="mt-2 font-display text-2xl font-semibold text-[#141715]">
                        Atur Shot, Susu, hingga Aduk Gelas
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#4B534D]">
                        Geser rasio espresso 1 sampai 3 shot, pilih susu segar, oat-almond
                        nabati, atau perasan jeruk coldbrew, tambah coffee jelly, dan lihat
                        profil rasanya.
                      </p>
                    </div>
                    <div className="mt-5">
                      <Link
                        href={coffeeStudioPath}
                        className="inline-flex min-h-11 items-center rounded-[10px] bg-[#141715] px-4 text-xs font-semibold text-white hover:bg-[#2A302C]"
                      >
                        Buka Barista Studio
                      </Link>
                    </div>
                  </div>
                </div>
              </article>

              {/* Warung Etalase Card */}
              <article className="overflow-hidden rounded-[18px] border border-[#D8DDD6] bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <img
                      src="/images/lauk/cumi-tongkol-balado.jpg"
                      alt="Lauk prasmanan Nusantara di Etalase Warung Modern TEGUK"
                      width={400}
                      height={400}
                      loading="lazy"
                      className="h-56 w-full object-cover sm:h-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:col-span-7">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4D3E]">
                        <BowlIcon className="h-4 w-4" />
                        <span>Etalase Warung Modern</span>
                      </span>
                      <h3 className="mt-2 font-display text-2xl font-semibold text-[#141715]">
                        Susun Piring Lauk Prasmanan
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#4B534D]">
                        Pilih nasi daun jeruk atau nasi merem melek, padukan ayam lengkuas,
                        cumi pete, oseng mercon, orek tempe, jukut goreng, dan sambal korek
                        langsung ke piring Anda.
                      </p>
                    </div>
                    <div className="mt-5">
                      <Link
                        href={warungStudioPath}
                        className="inline-flex min-h-11 items-center rounded-[10px] bg-[#1B4D3E] px-4 text-xs font-semibold text-white hover:bg-[#143B2F]"
                      >
                        Buka Etalase Warung
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Featured Real-Photo Menu Grid */}
        <section id="menu-pilihan" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#141715] sm:text-3xl">
                Pilihan Favorit Pengunjung
              </h2>
              <p className="mt-1 text-sm text-[#4B534D]">
                Dari Seri Kopi Susu, Seri Oat &amp; Coldbrew, hingga hidangan Warung hangat.
              </p>
            </div>
            <HomeTablePicker tables={tableLinks} variant="nav" />
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredItems.map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[16px] border border-[#D8DDD6] bg-white"
              >
                <img
                  src={item.visualKey}
                  alt={item.name}
                  width={320}
                  height={240}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <span className="text-[11px] font-semibold text-[#1B4D3E]">
                      {item.category.name}
                    </span>
                    <h3 className="mt-1 text-base font-semibold text-[#141715]">
                      {item.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4B534D]">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#EEF1EC] pt-3">
                    <span className="tabular-nums text-sm font-semibold text-[#8C5225]">
                      {formatRupiah(item.basePrice)}
                    </span>
                    <Link
                      href={tableLinks[0]?.menuPath || "/"}
                      className="text-xs font-semibold text-[#1B4D3E] hover:underline"
                    >
                      Pesan
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#D8DDD6] bg-[#141715] py-8 text-[#D8DDD6]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <KalaLogo inverted />
            <p className="mt-2 text-xs text-[#9CA3AF]">
              Jl. Pajajaran Indah No. 18, Bogor · Buka Setiap Hari 07.00 - 23.00 WIB
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link
              href={tableLinks[0]?.menuPath || "/"}
              className="font-semibold text-white hover:underline"
            >
              Menu Meja
            </Link>
            <Link
              href="/staff"
              className="font-semibold text-[#9CA3AF] hover:text-white"
            >
              Portal Staf
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
