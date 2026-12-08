"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTableCart } from "@/lib/client/cart-store";
import { formatRupiah, PAYMENT_STATUS_LABEL } from "@/lib/format";
import type { CatalogMenuItem, PaymentStatus, SavedRecipeCard } from "@/lib/types";
import {
  BowlIcon,
  CoffeeCupIcon,
  MenuPhoto,
  ReceiptIcon,
} from "@/components/icons/KalaIcons";
import { ModalDialog } from "@/components/ui/ModalDialog";

interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
}

interface RecentOrderDTO {
  id: string;
  orderNumber: string;
  customerName: string;
  paymentStatus: PaymentStatus;
  grandTotal: number;
  createdAt: string;
}

export function TableMenuClient({
  tableCode,
  tableToken,
}: {
  tableCode: string;
  tableToken: string;
}) {
  const { addItem, savedRecipes, deleteRecipeCard } = useTableCart();
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [items, setItems] = useState<CatalogMenuItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrderDTO[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<CatalogMenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<Record<string, string>>({});
  const [modalQty, setModalQty] = useState(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [catRes, tableRes] = await Promise.all([
          fetch("/api/catalog"),
          fetch(
            `/api/tables/${encodeURIComponent(tableCode)}/verify?t=${encodeURIComponent(tableToken)}`
          ),
        ]);
        if (!catRes.ok) throw new Error("Gagal memuat daftar menu.");
        const catData = await catRes.json();
        const tableData = tableRes.ok ? await tableRes.json() : { recentOrders: [] };
        if (!active) return;
        setCategories(catData.categories || []);
        setItems(catData.items || []);
        setRecentOrders(tableData.recentOrders || []);
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Gagal memuat katalog.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [tableCode, tableToken]);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  }

  function openItemModal(item: CatalogMenuItem) {
    if (!item.isAvailable) return;
    const defaults: Record<string, string> = {};
    for (const g of item.modifiers) {
      if (g.options[0]) defaults[g.key] = g.options[0].label;
    }
    setSelectedMods(defaults);
    setModalQty(1);
    setSelectedItem(item);
  }

  function handleAddSignatureFromModal() {
    if (!selectedItem) return;
    let delta = 0;
    const summary: string[] = [];
    for (const g of selectedItem.modifiers) {
      const chosen = selectedMods[g.key] || g.options[0]?.label;
      const opt = g.options.find((o) => o.label === chosen) || g.options[0];
      if (opt) {
        delta += opt.priceDelta;
        summary.push(`${g.label}: ${opt.label}`);
      }
    }

    addItem({
      clientId: `sig-${selectedItem.id}-${Date.now()}`,
      itemType: "SIGNATURE",
      station: selectedItem.station,
      menuItemId: selectedItem.id,
      title: selectedItem.name,
      unitPrice: selectedItem.basePrice + delta,
      quantity: modalQty,
      summaryLines: summary,
      selectedModifiers: selectedMods,
      visualKey: selectedItem.visualKey,
    });
    showToast(`${selectedItem.name} masuk keranjang.`);
    setSelectedItem(null);
  }

  function handleReorderSavedRecipe(card: SavedRecipeCard) {
    if (card.builderType === "COFFEE" && card.coffeeConfig) {
      addItem({
        clientId: `saved-coffee-${Date.now()}`,
        itemType: "CUSTOM_COFFEE",
        station: "BARISTA",
        title: `Racik Kopi: ${card.name}`,
        customRecipeName: card.name,
        unitPrice: card.estimatedPrice,
        quantity: 1,
        summaryLines: card.summary.split(" · "),
        coffeeConfig: card.coffeeConfig,
      });
      showToast(`Racikan "${card.name}" masuk keranjang.`);
    } else if (card.builderType === "BOWL" && card.bowlConfig) {
      addItem({
        clientId: `saved-bowl-${Date.now()}`,
        itemType: "CUSTOM_BOWL",
        station: "KITCHEN",
        title: `Piring Warung: ${card.name}`,
        customRecipeName: card.name,
        unitPrice: card.estimatedPrice,
        quantity: 1,
        summaryLines: card.summary.split(" · "),
        bowlConfig: card.bowlConfig,
      });
      showToast(`Piring "${card.name}" masuk keranjang.`);
    }
  }

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const catMatch =
        activeCategory === "all" || item.categorySlug === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const queryMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [items, activeCategory, searchQuery]);

  const modalUnitPrice = useMemo(() => {
    if (!selectedItem) return 0;
    let delta = 0;
    for (const g of selectedItem.modifiers) {
      const chosen = selectedMods[g.key] || g.options[0]?.label;
      const opt = g.options.find((o) => o.label === chosen);
      if (opt) delta += opt.priceDelta;
    }
    return selectedItem.basePrice + delta;
  }, [selectedItem, selectedMods]);

  const coffeeLabHref = `/m/${encodeURIComponent(tableCode)}/racik-kopi?t=${encodeURIComponent(tableToken)}`;
  const bowlLabHref = `/m/${encodeURIComponent(tableCode)}/racik-mangkuk?t=${encodeURIComponent(tableToken)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      {toastMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-40 rounded-[12px] border border-[#1B4D3E] bg-[#1B4D3E] px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}

      {/* Active orders shortcut for this table */}
      {recentOrders.length > 0 ? (
        <section
          aria-label="Pesanan aktif meja ini"
          className="mb-6 rounded-[14px] border border-[#D8DDD6] bg-[#EEF1EC] p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#141715]">
              <ReceiptIcon className="h-4 w-4 text-[#1B4D3E]" />
              <span>Pesanan Aktif Meja Ini</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentOrders.slice(0, 3).map((ord) => (
                <Link
                  key={ord.id}
                  href={`/m/${encodeURIComponent(tableCode)}/pesanan/${encodeURIComponent(ord.id)}?t=${encodeURIComponent(tableToken)}`}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#D8DDD6] bg-white px-3 text-xs font-semibold text-[#141715] hover:border-[#1B4D3E]"
                >
                  <span>{ord.orderNumber}</span>
                  <span className="text-[#4B534D]">
                    ({PAYMENT_STATUS_LABEL[ord.paymentStatus]})
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Focal Point: Interactive Pour Studio & Warung Etalase with Real Photos */}
      <section aria-labelledby="lab-racik-heading">
        <h1
          id="lab-racik-heading"
          className="font-display text-[clamp(1.65rem,3.6vw,2.4rem)] font-semibold leading-tight text-[#141715]"
        >
          Studio Racik &amp; Etalase Warung
        </h1>
        <p className="mt-1 text-sm text-[#4B534D]">
          Tuang kopi sesuai takaran sendiri atau susun piring lauk Nusantara langsung dari layar.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link
            href={coffeeLabHref}
            className="group flex items-center justify-between gap-4 rounded-[16px] border border-[#2A302C] bg-[#141715] p-5 text-[#F7F8F6] transition-colors hover:border-[#1B4D3E]"
          >
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6884E]">
                <CoffeeCupIcon className="h-4 w-4" />
                <span>Barista Pour Studio</span>
              </span>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-white sm:text-2xl">
                Racik Kopi Sendiri
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CFD6CE]">
                Geser takaran shot, susu oat-almond, gula aren, coffee jelly, dan aduk gelas
                langsung.
              </p>
              <span className="mt-4 inline-flex min-h-10 items-center rounded-[10px] bg-[#1B4D3E] px-4 text-xs font-semibold text-white group-hover:bg-[#236350]">
                Buka Barista Studio
              </span>
            </div>
            <img
              src="/images/menu/es-kopi-aren.jpg"
              alt="Es Kopi Susu Gula Aren TEGUK"
              width={112}
              height={112}
              fetchPriority="high"
              className="h-24 w-24 shrink-0 rounded-[12px] border border-white/15 object-cover sm:h-28 sm:w-28"
            />
          </Link>

          <Link
            href={bowlLabHref}
            className="group flex items-center justify-between gap-4 rounded-[16px] border border-[#D8DDD6] bg-[#EEF1EC] p-5 text-[#141715] transition-colors hover:border-[#1B4D3E]"
          >
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4D3E]">
                <BowlIcon className="h-4 w-4" />
                <span>Etalase Warung Modern</span>
              </span>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-[#141715] sm:text-2xl">
                Susun Piring Prasmanan
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B534D]">
                Pilih nasi daun jeruk atau nasi merem melek, lauk cumi pete, ayam lengkuas,
                sayur, dan sambal korek.
              </p>
              <span className="mt-4 inline-flex min-h-10 items-center rounded-[10px] bg-[#141715] px-4 text-xs font-semibold text-white group-hover:bg-[#2A302C]">
                Buka Etalase Warung
              </span>
            </div>
            <img
              src="/images/lauk/ayam-goreng-suwir.jpg"
              alt="Etalase Lauk Warung TEGUK"
              width={112}
              height={112}
              fetchPriority="high"
              className="h-24 w-24 shrink-0 rounded-[12px] border border-[#D8DDD6] object-cover sm:h-28 sm:w-28"
            />
          </Link>
        </div>
      </section>

      {/* Saved Custom Recipe Cards */}
      {savedRecipes.length > 0 ? (
        <section className="mt-8" aria-labelledby="saved-recipes-heading">
          <h2
            id="saved-recipes-heading"
            className="font-display text-lg font-semibold text-[#141715]"
          >
            Kartu Resep Racikan Tersimpan
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedRecipes.map((card) => (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-[14px] border border-[#D8DDD6] bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EEF1EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B534D]">
                      {card.builderType === "COFFEE" ? "Barista Studio" : "Etalase Warung"}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteRecipeCard(card.id)}
                      className="text-xs font-medium text-[#4B534D] hover:text-[#B42318]"
                    >
                      Hapus
                    </button>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-[#141715]">
                    {card.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B534D]">{card.summary}</p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#EEF1EC] pt-3">
                  <span className="tabular-nums text-sm font-semibold text-[#8C5225]">
                    {formatRupiah(card.estimatedPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReorderSavedRecipe(card)}
                    className="min-h-10 rounded-[10px] bg-[#1B4D3E] px-3.5 text-xs font-semibold text-white hover:bg-[#143B2F]"
                  >
                    Pesan Lagi
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Full Real-Photo Menu Catalog */}
      <section className="mt-10" aria-labelledby="signature-menu-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="signature-menu-heading"
              className="font-display text-2xl font-semibold text-[#141715]"
            >
              Daftar Menu Lengkap TEGUK
            </h2>
            <p className="mt-0.5 text-sm text-[#4B534D]">
              Seri Kopi Susu, Seri Oat &amp; Coldbrew, Bukan Kopi, Warung Nasi &amp; Mie, hingga
              Cemilan.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <label htmlFor="menu-search" className="sr-only">
              Cari menu
            </label>
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kopi, merem melek, cireng..."
              className="min-h-11 w-full rounded-[10px] border border-[#D8DDD6] bg-white px-3.5 text-sm text-[#141715]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Kategori menu"
          className="mt-4 flex gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
            className={`min-h-11 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors ${
              activeCategory === "all"
                ? "bg-[#141715] text-white"
                : "border border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#EEF1EC]"
            }`}
          >
            Semua Menu ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.slug}
              onClick={() => setActiveCategory(cat.slug)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors ${
                activeCategory === cat.slug
                  ? "bg-[#141715] text-white"
                  : "border border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#EEF1EC]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-[14px] border border-[#D8DDD6] bg-[#EEF1EC]"
              />
            ))}
          </div>
        ) : errorMsg ? (
          <div
            role="alert"
            className="mt-5 rounded-[14px] border border-[#B42318] bg-[#FCEAE8] p-5 text-sm text-[#B42318]"
          >
            <p className="font-semibold">{errorMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 min-h-10 rounded-[10px] bg-[#B42318] px-4 text-xs font-semibold text-white"
            >
              Muat Ulang Menu
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-5 rounded-[14px] border border-dashed border-[#D8DDD6] bg-white p-8 text-center">
            <p className="font-display text-lg font-semibold text-[#141715]">
              Menu tidak ditemukan
            </p>
            <p className="mt-1 text-sm text-[#4B534D]">
              Coba kata kunci lain atau pilih tab Semua Menu.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
              className="mt-4 min-h-11 rounded-[10px] border border-[#D8DDD6] bg-[#F7F8F6] px-4 text-xs font-semibold text-[#141715]"
            >
              Tampilkan Semua Menu
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className={`flex gap-3.5 rounded-[14px] border p-3.5 transition-colors ${
                  item.isAvailable
                    ? "border-[#D8DDD6] bg-white hover:border-[#1B4D3E]/50"
                    : "border-[#D8DDD6] bg-[#EEF1EC] opacity-75"
                }`}
              >
                <div className="shrink-0">
                  <MenuPhoto
                    src={item.visualKey}
                    alt={item.name}
                    className="h-24 w-24"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold leading-snug text-[#141715]">
                        {item.name}
                      </h3>
                      {!item.isAvailable ? (
                        <span className="shrink-0 rounded-full bg-[#FCEAE8] px-2 py-0.5 text-[11px] font-semibold text-[#B42318]">
                          Habis
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4B534D]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="tabular-nums text-sm font-semibold text-[#8C5225]">
                        {formatRupiah(item.basePrice)}
                      </p>
                      <p className="text-[11px] text-[#4B534D]">
                        ~{item.prepMinutes} menit
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => openItemModal(item)}
                      className="min-h-11 rounded-[10px] border border-[#1B4D3E] bg-[#F7F8F6] px-3.5 text-xs font-semibold text-[#1B4D3E] transition-colors hover:bg-[#1B4D3E] hover:text-white disabled:border-[#D8DDD6] disabled:bg-[#EEF1EC] disabled:text-[#4B534D]"
                    >
                      {item.isAvailable ? "Tambah" : "Stok Habis"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Signature Item Detail & Modifier Modal */}
      <ModalDialog
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name || "Detail Menu"}
        subtitle={
          selectedItem
            ? `${selectedItem.categoryName} · ~${selectedItem.prepMinutes} menit`
            : undefined
        }
        footer={
          selectedItem ? (
            <button
              type="button"
              onClick={handleAddSignatureFromModal}
              className="flex min-h-12 w-full items-center justify-between rounded-[10px] bg-[#1B4D3E] px-4 text-sm font-semibold text-white hover:bg-[#143B2F]"
            >
              <span>Masukkan ke Keranjang</span>
              <span className="tabular-nums">
                {formatRupiah(modalUnitPrice * modalQty)}
              </span>
            </button>
          ) : undefined
        }
      >
        {selectedItem ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-[14px] border border-[#D8DDD6] bg-white p-3.5">
              <MenuPhoto
                src={selectedItem.visualKey}
                alt={selectedItem.name}
                className="h-24 w-24 shrink-0"
              />
              <p className="text-sm leading-relaxed text-[#4B534D]">
                {selectedItem.description}
              </p>
            </div>

            {selectedItem.modifiers.map((group) => (
              <fieldset key={group.key} className="space-y-2">
                <legend className="text-xs font-semibold text-[#141715]">
                  {group.label}
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.options.map((opt) => {
                    const active =
                      (selectedMods[group.key] || group.options[0]?.label) === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          setSelectedMods((prev) => ({ ...prev, [group.key]: opt.label }))
                        }
                        className={`flex min-h-11 items-center justify-between rounded-[10px] border px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#1B4D3E] bg-[#E4EFE9] text-[#141715]"
                            : "border-[#D8DDD6] bg-white text-[#141715] hover:bg-[#EEF1EC]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {opt.priceDelta > 0 ? (
                          <span className="tabular-nums text-[#8C5225]">
                            +{formatRupiah(opt.priceDelta)}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="flex items-center justify-between rounded-[14px] border border-[#D8DDD6] bg-white px-4 py-3">
              <span className="text-sm font-semibold text-[#141715]">Jumlah</span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D8DDD6] bg-[#F7F8F6] text-base font-semibold"
                >
                  -
                </button>
                <span className="w-8 text-center tabular-nums text-sm font-semibold">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                  aria-label="Tambah jumlah"
                  className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D8DDD6] bg-[#F7F8F6] text-base font-semibold"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </ModalDialog>
    </div>
  );
}
