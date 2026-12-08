"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StaffNavBar } from "@/components/staff/StaffNavBar";
import { formatRupiah } from "@/lib/format";
import type { StaffRole } from "@/lib/types";

interface AdminOverview {
  report: {
    paidOrdersToday: number;
    pendingCashToday: number;
    totalRevenueToday: number;
    qrisRevenueToday: number;
    cashRevenueToday: number;
    customItemsSold: number;
    topItems: Array<{ title: string; itemType: string; qty: number; revenue: number }>;
  };
  categories: Array<{ id: string; name: string; slug: string }>;
  menuItems: Array<{
    id: string;
    name: string;
    station: string;
    basePrice: number;
    isAvailable: boolean;
    category: { name: string };
  }>;
  components: Array<{
    id: string;
    builderType: string;
    stepKey: string;
    code: string;
    name: string;
    priceDelta: number;
    isAvailable: boolean;
  }>;
  tables: Array<{
    id: string;
    code: string;
    name: string;
    area: string;
    seats: number;
    tokenVersion: number;
    menuPath: string;
    fullUrl: string;
    qrDataUrl: string;
    isActive: boolean;
  }>;
}

type AdminTab = "report" | "menu" | "ingredients" | "tables";

export function AdminConsoleClient({
  session,
}: {
  session: { userId: string; name: string; role: StaffRole };
}) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("report");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ingredientFilter, setIngredientFilter] = useState<"COFFEE" | "BOWL">("COFFEE");

  // Add Menu form state
  const [newMenuName, setNewMenuName] = useState("");
  const [newMenuDesc, setNewMenuDesc] = useState("");
  const [newMenuPrice, setNewMenuPrice] = useState("32000");
  const [newMenuStation, setNewMenuStation] = useState<"BARISTA" | "KITCHEN">("BARISTA");
  const [newMenuCategory, setNewMenuCategory] = useState("");

  // Add Table form state
  const [newTableCode, setNewTableCode] = useState("");
  const [newTableName, setNewTableName] = useState("");
  const [newTableArea, setNewTableArea] = useState("Indoor");
  const [newTableSeats, setNewTableSeats] = useState("4");

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/admin/overview", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat panel admin.");
      const json = (await res.json()) as AdminOverview;
      setData(json);
      if (json.categories[0] && !newMenuCategory) {
        setNewMenuCategory(json.categories[0].id);
      }
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, [newMenuCategory]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 3000);
  }

  async function toggleMenuStock(id: string, current: boolean) {
    const res = await fetch(`/api/staff/admin/menu/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !current }),
    });
    if (res.ok) {
      flash("Status stok menu diperbarui.");
      await loadOverview();
    }
  }

  async function toggleComponentStock(id: string, current: boolean) {
    const res = await fetch(`/api/staff/admin/components/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !current }),
    });
    if (res.ok) {
      flash("Ketersediaan bahan Lab Racik diperbarui.");
      await loadOverview();
    }
  }

  async function handleCreateMenu(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/staff/admin/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: newMenuCategory || data?.categories[0]?.id,
        name: newMenuName,
        description: newMenuDesc,
        station: newMenuStation,
        basePrice: Number(newMenuPrice),
        visualKey:
          newMenuStation === "BARISTA"
            ? "/images/menu/es-kopi-aren.jpg"
            : "/images/menu/nasi-merem-melek.jpg",
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      flash(out.error || "Gagal menambah menu.");
      return;
    }
    setNewMenuName("");
    setNewMenuDesc("");
    flash(`Menu "${out.item.name}" berhasil ditambahkan.`);
    await loadOverview();
  }

  async function handleCreateTable(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/staff/admin/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newTableCode,
        name: newTableName,
        area: newTableArea,
        seats: Number(newTableSeats),
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      flash(out.error || "Gagal menambah meja.");
      return;
    }
    setNewTableCode("");
    setNewTableName("");
    flash(`Meja ${out.table.code} dan QR token berhasil dibuat.`);
    await loadOverview();
  }

  async function handleRotateToken(tableId: string, code: string) {
    const res = await fetch(
      `/api/staff/admin/tables/${encodeURIComponent(tableId)}/rotate-token`,
      { method: "POST" }
    );
    if (res.ok) {
      flash(`Token QR untuk ${code} dirotasi. Stiker QR lama otomatis tidak berlaku.`);
      await loadOverview();
    }
  }

  function downloadQrImage(qrDataUrl: string, code: string) {
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `QR-TEGUK-${code}.png`;
    link.click();
  }

  return (
    <div className="min-h-dvh bg-[#F7F8F6] text-[#141715]">
      <StaffNavBar staffName={session.name} staffRole={session.role} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1E1611] sm:text-3xl">
              Panel Admin &amp; Generator QR Meja
            </h1>
            <p className="mt-1 text-sm text-[#5C4D42]">
              Kelola menu, ketersediaan bahan Lab Racik, token QR meja, serta ringkasan penjualan
              berbasis transaksi nyata.
            </p>
          </div>
          {notice ? (
            <div
              role="status"
              className="rounded-[10px] border border-[#245B3F] bg-[#E3F0E8] px-3.5 py-2 text-xs font-semibold text-[#245B3F]"
            >
              {notice}
            </div>
          ) : null}
        </div>

        {/* Admin Section Tabs */}
        <div
          role="tablist"
          aria-label="Bagian panel admin"
          className="flex flex-wrap gap-2 border-b border-[#E2D7C8] pb-3"
        >
          {(
            [
              { id: "report", label: "Laporan Harian" },
              { id: "menu", label: "Menu Signature" },
              { id: "ingredients", label: "Bahan Lab Racik" },
              { id: "tables", label: "Meja & QR Generator" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 rounded-[10px] px-4 text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#1B4D3E] text-white"
                    : "border border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#EEF1EC]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-[#5C4D42]">Memuat data operasional...</p>
        ) : errorMsg || !data ? (
          <div className="rounded-[14px] border border-[#B42318] bg-[#FCEAE8] p-5 text-sm text-[#B42318]">
            {errorMsg || "Data admin tidak tersedia."}
          </div>
        ) : (
          <>
            {activeTab === "report" ? (
              <section className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-[14px] border border-[#E2D7C8] bg-white p-4">
                    <p className="text-xs font-medium text-[#5C4D42]">Omzet Lunas Hari Ini</p>
                    <p className="mt-1 tabular-nums text-2xl font-semibold text-[#1E1611]">
                      {formatRupiah(data.report.totalRevenueToday)}
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[#E2D7C8] bg-white p-4">
                    <p className="text-xs font-medium text-[#5C4D42]">Pesanan Lunas</p>
                    <p className="mt-1 tabular-nums text-2xl font-semibold text-[#1E1611]">
                      {data.report.paidOrdersToday}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C4D42]">
                      {data.report.pendingCashToday} menunggu konfirmasi kasir
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[#E2D7C8] bg-white p-4">
                    <p className="text-xs font-medium text-[#5C4D42]">QRIS vs Tunai Hari Ini</p>
                    <p className="mt-1 tabular-nums text-sm font-semibold text-[#1E1611]">
                      QRIS: {formatRupiah(data.report.qrisRevenueToday)}
                    </p>
                    <p className="tabular-nums text-sm font-semibold text-[#5C4D42]">
                      Kasir: {formatRupiah(data.report.cashRevenueToday)}
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[#E2D7C8] bg-white p-4">
                    <p className="text-xs font-medium text-[#5C4D42]">
                      Total Racikan Custom Terjual
                    </p>
                    <p className="mt-1 tabular-nums text-2xl font-semibold text-[#A84A14]">
                      {data.report.customItemsSold}
                    </p>
                  </div>
                </div>

                <div className="rounded-[16px] border border-[#E2D7C8] bg-white p-5">
                  <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                    Menu &amp; Racikan Terlaris (Data Transaksi Nyata)
                  </h2>
                  {data.report.topItems.length === 0 ? (
                    <p className="mt-3 text-sm text-[#5C4D42]">
                      Belum ada pesanan lunas tercatat. Buat dan lunasi pesanan dari halaman meja
                      untuk melihat ringkasan di sini.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-[#EFE8DC]">
                      {data.report.topItems.map((row) => (
                        <li
                          key={row.title}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div>
                            <span className="font-semibold text-[#1E1611]">{row.title}</span>
                            <span className="ml-2 rounded-full bg-[#EFE8DC] px-2 py-0.5 text-[11px] font-semibold text-[#5C4D42]">
                              {row.itemType === "SIGNATURE" ? "Signature" : "Lab Racik"}
                            </span>
                          </div>
                          <span className="tabular-nums font-semibold text-[#1E1611]">
                            {row.qty} porsi · {formatRupiah(row.revenue)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ) : null}

            {activeTab === "menu" ? (
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-[16px] border border-[#E2D7C8] bg-white p-5 lg:col-span-8">
                  <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                    Daftar Menu Signature ({data.menuItems.length})
                  </h2>
                  <div className="mt-4 divide-y divide-[#EFE8DC]">
                    {data.menuItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1E1611]">{item.name}</p>
                          <p className="text-xs text-[#5C4D42]">
                            {item.category.name} · {item.station} ·{" "}
                            <span className="tabular-nums font-semibold text-[#1E1611]">
                              {formatRupiah(item.basePrice)}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleMenuStock(item.id, item.isAvailable)}
                          className={`min-h-10 rounded-[10px] px-3.5 text-xs font-semibold ${
                            item.isAvailable
                              ? "bg-[#E3F0E8] text-[#245B3F] hover:bg-[#D0E6D8]"
                              : "bg-[#FCEAE8] text-[#B42318] hover:bg-[#FAD6D2]"
                          }`}
                        >
                          {item.isAvailable ? "Tersedia (Klik untuk Habis)" : "Stok Habis"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleCreateMenu}
                  className="h-fit space-y-3.5 rounded-[16px] border border-[#E2D7C8] bg-white p-5 lg:col-span-4"
                >
                  <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                    Tambah Menu Baru
                  </h2>
                  <div>
                    <label htmlFor="admin-menu-name" className="block text-xs font-semibold">
                      Nama Menu
                    </label>
                    <input
                      id="admin-menu-name"
                      type="text"
                      required
                      value={newMenuName}
                      onChange={(e) => setNewMenuName(e.target.value)}
                      placeholder="Contoh: Es Kopi Susu Kayu Manis"
                      className="kala-field mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-menu-desc" className="block text-xs font-semibold">
                      Deskripsi Singkat
                    </label>
                    <textarea
                      id="admin-menu-desc"
                      rows={2}
                      required
                      value={newMenuDesc}
                      onChange={(e) => setNewMenuDesc(e.target.value)}
                      placeholder="Jelaskan bahan utama dan karakter rasa"
                      className="kala-field mt-1 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="admin-menu-price" className="block text-xs font-semibold">
                        Harga (Rp)
                      </label>
                      <input
                        id="admin-menu-price"
                        type="number"
                        required
                        min={5000}
                        step={500}
                        value={newMenuPrice}
                        onChange={(e) => setNewMenuPrice(e.target.value)}
                        className="kala-field mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-menu-station" className="block text-xs font-semibold">
                        Station KDS
                      </label>
                      <select
                        id="admin-menu-station"
                        value={newMenuStation}
                        onChange={(e) =>
                          setNewMenuStation(e.target.value as "BARISTA" | "KITCHEN")
                        }
                        className="mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                      >
                        <option value="BARISTA">Barista</option>
                        <option value="KITCHEN">Kitchen</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="admin-menu-cat" className="block text-xs font-semibold">
                      Kategori
                    </label>
                    <select
                      id="admin-menu-cat"
                      value={newMenuCategory}
                      onChange={(e) => setNewMenuCategory(e.target.value)}
                      className="mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                    >
                      {data.categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="min-h-11 w-full rounded-[10px] bg-[#A84A14] px-4 text-xs font-semibold text-white hover:bg-[#9A3412]"
                  >
                    Simpan Menu Baru
                  </button>
                </form>
              </section>
            ) : null}

            {activeTab === "ingredients" ? (
              <section className="rounded-[16px] border border-[#E2D7C8] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8DC] pb-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#1E1611]">
                      Stok Bahan Lab Racik
                    </h2>
                    <p className="text-xs text-[#5C4D42]">
                      Menandai bahan sebagai habis otomatis mengunci pilihan tersebut di HP
                      pelanggan.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIngredientFilter("COFFEE")}
                      className={`min-h-10 rounded-full px-4 text-xs font-semibold ${
                        ingredientFilter === "COFFEE"
                          ? "bg-[#1E1611] text-white"
                          : "border border-[#D6C8B6] bg-[#FAF6F0]"
                      }`}
                    >
                      Bahan Kopi
                    </button>
                    <button
                      type="button"
                      onClick={() => setIngredientFilter("BOWL")}
                      className={`min-h-10 rounded-full px-4 text-xs font-semibold ${
                        ingredientFilter === "BOWL"
                          ? "bg-[#1E1611] text-white"
                          : "border border-[#D6C8B6] bg-[#FAF6F0]"
                      }`}
                    >
                      Bahan Mangkuk
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {data.components
                    .filter((c) => c.builderType === ingredientFilter)
                    .map((comp) => (
                      <div
                        key={comp.id}
                        className="flex items-center justify-between gap-3 rounded-[12px] border border-[#EFE8DC] bg-[#FAF6F0] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold uppercase text-[#7A6A5E]">
                            {comp.stepKey}
                          </span>
                          <p className="truncate text-sm font-semibold text-[#1E1611]">
                            {comp.name}
                          </p>
                          <p className="tabular-nums text-xs text-[#5C4D42]">
                            {comp.priceDelta > 0
                              ? `+${formatRupiah(comp.priceDelta)}`
                              : "Termasuk harga dasar"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleComponentStock(comp.id, comp.isAvailable)}
                          className={`min-h-10 shrink-0 rounded-[10px] px-3 text-xs font-semibold ${
                            comp.isAvailable
                              ? "bg-[#E3F0E8] text-[#245B3F]"
                              : "bg-[#FCEAE8] text-[#B42318]"
                          }`}
                        >
                          {comp.isAvailable ? "Tersedia" : "Habis"}
                        </button>
                      </div>
                    ))}
                </div>
              </section>
            ) : null}

            {activeTab === "tables" ? (
              <section className="space-y-6">
                <form
                  onSubmit={handleCreateTable}
                  className="grid grid-cols-1 items-end gap-3 rounded-[16px] border border-[#E2D7C8] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <div>
                    <label htmlFor="new-table-code" className="block text-xs font-semibold">
                      Kode Meja
                    </label>
                    <input
                      id="new-table-code"
                      type="text"
                      required
                      value={newTableCode}
                      onChange={(e) => setNewTableCode(e.target.value)}
                      placeholder="M-13"
                      className="kala-field mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-table-name" className="block text-xs font-semibold">
                      Nama Meja
                    </label>
                    <input
                      id="new-table-name"
                      type="text"
                      required
                      value={newTableName}
                      onChange={(e) => setNewTableName(e.target.value)}
                      placeholder="Meja 13"
                      className="kala-field mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-table-area" className="block text-xs font-semibold">
                      Area
                    </label>
                    <input
                      id="new-table-area"
                      type="text"
                      required
                      value={newTableArea}
                      onChange={(e) => setNewTableArea(e.target.value)}
                      placeholder="Indoor / Teras Teduh"
                      className="kala-field mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-table-seats" className="block text-xs font-semibold">
                      Kursi
                    </label>
                    <input
                      id="new-table-seats"
                      type="number"
                      min={1}
                      max={20}
                      required
                      value={newTableSeats}
                      onChange={(e) => setNewTableSeats(e.target.value)}
                      className="kala-field mt-1 min-h-11 w-full rounded-[10px] border border-[#D6C8B6] bg-[#FAF6F0] px-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-11 rounded-[10px] bg-[#A84A14] px-4 text-xs font-semibold text-white hover:bg-[#9A3412]"
                  >
                    Tambah Meja &amp; QR
                  </button>
                </form>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.tables.map((t) => (
                    <article
                      key={t.id}
                      className="flex flex-col justify-between rounded-[16px] border border-[#E2D7C8] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#1E1611]">
                            {t.name} ({t.code})
                          </h3>
                          <p className="text-xs text-[#5C4D42]">
                            {t.area} · {t.seats} kursi · Token v{t.tokenVersion}
                          </p>
                        </div>
                        <Link
                          href={t.menuPath}
                          className="min-h-9 rounded-[8px] border border-[#D6C8B6] px-2.5 py-1.5 text-xs font-semibold text-[#A84A14] hover:bg-[#F6E7DC]"
                        >
                          Buka Meja
                        </Link>
                      </div>

                      <div className="my-3 flex justify-center rounded-[12px] bg-[#FAF6F0] p-3">
                        <img
                          src={t.qrDataUrl}
                          alt={`QR Meja ${t.code}`}
                          width={160}
                          height={160}
                          className="h-40 w-40 rounded-[8px]"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => downloadQrImage(t.qrDataUrl, t.code)}
                          className="min-h-11 flex-1 rounded-[10px] bg-[#1E1611] px-3 text-xs font-semibold text-white hover:bg-[#3A2D25]"
                        >
                          Unduh QR PNG
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRotateToken(t.id, t.code)}
                          className="min-h-11 rounded-[10px] border border-[#D6C8B6] bg-white px-3 text-xs font-semibold text-[#1E1611] hover:bg-[#EFE8DC]"
                        >
                          Rotasi Token
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
