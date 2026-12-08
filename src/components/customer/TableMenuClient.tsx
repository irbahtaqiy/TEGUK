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

  const groupedSections = useMemo(() => {
    if (activeCategory !== "all" || searchQuery.trim().length > 0) {
      const activeCatObj = categories.find((c) => c.slug === activeCategory);
      return [
        {
          slug: activeCategory,
          name: activeCatObj ? activeCatObj.name : "Hasil Pencarian",
          items: filteredItems,
        },
      ];
    }
    return categories
      .map((cat) => ({
        slug: cat.slug,
        name: cat.name,
        items: filteredItems.filter((item) => item.categorySlug === cat.slug),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [activeCategory, categories, filteredItems, searchQuery]);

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
    <div className="mx-auto max-w-[1240px] px-5 pt-7 sm:px-8 sm:pt-9">
      {toastMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-20 z-40 rounded-[6px] bg-[#162922] px-4 py-2.5 text-sm font-medium text-[#EFEBE3] shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}

      {/* Active orders bar for this table */}
      {recentOrders.length > 0 ? (
        <section
          aria-label="Pesanan aktif meja ini"
          className="mb-7 border border-[#CFC8BA] bg-[#FAF8F4] px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#181A17]">
              <ReceiptIcon className="h-4 w-4 text-[#1B4D3E]" />
              <span>Pesanan Aktif Meja Ini</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentOrders.slice(0, 3).map((ord) => (
                <Link
                  key={ord.id}
                  href={`/m/${encodeURIComponent(tableCode)}/pesanan/${encodeURIComponent(ord.id)}?t=${encodeURIComponent(tableToken)}`}
                  className="font-mono-spec inline-flex min-h-9 items-center gap-2 border border-[#CFC8BA] bg-[#EFEBE3] px-3 text-xs font-medium text-[#181A17] hover:border-[#1B4D3E]"
                >
                  <span>{ord.orderNumber}</span>
                  <span className="text-[#4B4F48]">
                    ({PAYMENT_STATUS_LABEL[ord.paymentStatus]})
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Editorial Craft Studios Doorway */}
      <section aria-labelledby="lab-racik-heading">
        <div className="flex flex-col justify-between gap-3 border-b border-[#CFC8BA] pb-5 md:flex-row md:items-end">
          <h1
            id="lab-racik-heading"
            className="font-display text-[clamp(1.9rem,4vw,3rem)] font-medium leading-[1.04] text-[#181A17]"
          >
            Racik langsung atau pilih dari buku menu.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-[#4B4F48]">
            Pesanan Anda diteruskan serentak ke layar Barista dan Dapur Warung.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Barista Pour Studio Architectural Doorway */}
          <Link
            href={coffeeLabHref}
            className="dark-surface photo-zoom-frame card-lift group grid grid-cols-12 overflow-hidden bg-[#162922] text-[#EFEBE3]"
          >
            <div className="col-span-7 flex flex-col justify-between p-5 sm:p-6">
              <div>
                <span className="font-mono-spec inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[#E8B87E]">
                  <CoffeeCupIcon className="h-3.5 w-3.5" />
                  <span>Barista Pour Studio</span>
                </span>
                <h2 className="mt-2 font-display text-2xl font-medium leading-tight text-[#EFEBE3] sm:text-[1.7rem]">
                  Racik Kopi Sendiri
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#C4D0C7]">
                  Atur 1-3 shot espresso, rasio susu oat-almond, gula aren, dan
                  aduk gelas langsung di layar.
                </p>
              </div>
              <span className="press-tactile mt-5 inline-flex min-h-10 w-fit items-center rounded-[6px] bg-[#EFEBE3] px-4 text-xs font-semibold text-[#162922] group-hover:bg-[#FAF8F4]">
                Buka Barista Studio
              </span>
            </div>
            <div className="col-span-5 overflow-hidden bg-[#0E1A15]">
              <img
                src="/images/menu/es-kopi-aren.jpg"
                alt="Es Kopi Susu Gula Aren TEGUK"
                width={320}
                height={360}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          </Link>

          {/* Etalase Warung Modern Architectural Doorway */}
          <Link
            href={bowlLabHref}
            className="photo-zoom-frame card-lift group grid grid-cols-12 overflow-hidden border border-[#CFC8BA] bg-[#E3DDD2] text-[#181A17]"
          >
            <div className="col-span-7 flex flex-col justify-between p-5 sm:p-6">
              <div>
                <span className="font-mono-spec inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[#1B4D3E]">
                  <BowlIcon className="h-3.5 w-3.5" />
                  <span>Etalase Warung Modern</span>
                </span>
                <h2 className="mt-2 font-display text-2xl font-medium leading-tight text-[#181A17] sm:text-[1.7rem]">
                  Susun Piring Prasmanan
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4B4F48]">
                  Padukan nasi daun jeruk, cumi pete, ayam suwir, orek tempe,
                  telur krispi, dan sambal korek.
                </p>
              </div>
              <span className="press-tactile mt-5 inline-flex min-h-10 w-fit items-center rounded-[6px] bg-[#181A17] px-4 text-xs font-semibold text-[#EFEBE3] group-hover:bg-[#1B4D3E]">
                Buka Etalase Warung
              </span>
            </div>
            <div className="col-span-5 overflow-hidden bg-[#D7CFC1]">
              <img
                src="/images/lauk/macro-oseng-mercon.jpg"
                alt="Etalase Lauk Oseng Daging Mercon Warung TEGUK"
                width={320}
                height={360}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          </Link>
        </div>
      </section>

      {/* Saved Custom Recipe Cards */}
      {savedRecipes.length > 0 ? (
        <section className="mt-10" aria-labelledby="saved-recipes-heading">
          <h2
            id="saved-recipes-heading"
            className="font-display text-xl font-medium text-[#181A17]"
          >
            Kartu Resep Racikan Tersimpan
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedRecipes.map((card) => (
              <div
                key={card.id}
                className="flex flex-col justify-between border border-[#CFC8BA] bg-[#FAF8F4] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-spec text-[11px] font-medium uppercase tracking-wider text-[#1B4D3E]">
                      {card.builderType === "COFFEE"
                        ? "Barista Studio"
                        : "Etalase Warung"}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteRecipeCard(card.id)}
                      className="text-xs font-medium text-[#4B4F48] hover:text-[#A61E14]"
                    >
                      Hapus
                    </button>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-medium text-[#181A17]">
                    {card.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B4F48]">
                    {card.summary}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#CFC8BA] pt-3">
                  <span className="font-mono-spec text-sm font-medium text-[#8B4519]">
                    {formatRupiah(card.estimatedPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReorderSavedRecipe(card)}
                    className="press-tactile min-h-10 rounded-[6px] bg-[#1B4D3E] px-3.5 text-xs font-semibold text-white hover:bg-[#13392D]"
                  >
                    Pesan Lagi
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Editorial Ruled Restaurant Menu Book */}
      <section className="mt-12" aria-labelledby="signature-menu-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="signature-menu-heading"
              className="font-display text-[clamp(1.6rem,3vw,2.3rem)] font-medium text-[#181A17]"
            >
              Buku Menu TEGUK
            </h2>
          </div>

          <div className="w-full sm:w-72">
            <label htmlFor="menu-search" className="sr-only">
              Cari menu
            </label>
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kopi, merem melek, cireng..."
              className="min-h-11 w-full rounded-[6px] border border-[#CFC8BA] bg-[#FAF8F4] px-3.5 text-sm text-[#181A17] placeholder:text-[#4B4F48]"
            />
          </div>
        </div>

        {/* Architectural Underline Category Filter Bar */}
        <div
          role="tablist"
          aria-label="Kategori menu"
          className="mt-5 flex gap-6 overflow-x-auto border-b border-[#CFC8BA]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
            className={`min-h-12 shrink-0 border-b-2 pb-3 text-sm font-semibold transition-colors ${
              activeCategory === "all"
                ? "border-[#181A17] text-[#181A17]"
                : "border-transparent text-[#4B4F48] hover:text-[#181A17]"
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
              className={`min-h-12 shrink-0 border-b-2 pb-3 text-sm font-semibold transition-colors ${
                activeCategory === cat.slug
                  ? "border-[#181A17] text-[#181A17]"
                  : "border-transparent text-[#4B4F48] hover:text-[#181A17]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse border-b border-[#CFC8BA] bg-[#E3DDD2]/50"
              />
            ))}
          </div>
        ) : errorMsg ? (
          <div
            role="alert"
            className="mt-6 border border-[#A61E14] bg-[#FAE6E4] p-5 text-sm text-[#A61E14]"
          >
            <p className="font-semibold">{errorMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="press-tactile mt-3 min-h-10 rounded-[6px] bg-[#A61E14] px-4 text-xs font-semibold text-white"
            >
              Muat Ulang Menu
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-6 border border-dashed border-[#CFC8BA] bg-[#FAF8F4] p-10 text-center">
            <p className="font-display text-xl font-medium text-[#181A17]">
              Menu tidak ditemukan
            </p>
            <p className="mt-1 text-sm text-[#4B4F48]">
              Coba kata kunci lain atau pilih tab Semua Menu.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
              className="press-tactile mt-4 min-h-11 rounded-[6px] border border-[#CFC8BA] bg-[#EFEBE3] px-4 text-xs font-semibold text-[#181A17]"
            >
              Tampilkan Semua Menu
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            {groupedSections.map((group) => (
              <div key={group.slug}>
                <div className="flex items-baseline justify-between border-b border-[#181A17]/25 pb-2.5">
                  <h3 className="font-display text-xl font-medium text-[#181A17]">
                    {group.name}
                  </h3>
                  <span className="font-mono-spec text-xs text-[#4B4F48]">
                    {group.items.length} pilihan
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
                  {group.items.map((item) => (
                    <article
                      key={item.id}
                      className={`photo-zoom-frame flex gap-4 border-b border-[#CFC8BA] py-5 ${
                        item.isAvailable ? "" : "opacity-65"
                      }`}
                    >
                      <div className="shrink-0 overflow-hidden">
                        <MenuPhoto
                          src={item.visualKey}
                          alt={item.name}
                          className="h-24 w-24 sm:h-28 sm:w-28"
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-display text-base font-medium leading-snug text-[#181A17] sm:text-lg">
                              {item.name}
                            </h4>
                            {!item.isAvailable ? (
                              <span className="shrink-0 bg-[#FAE6E4] px-2 py-0.5 text-[11px] font-semibold text-[#A61E14]">
                                Habis
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#4B4F48]">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono-spec text-sm font-medium text-[#8B4519]">
                              {formatRupiah(item.basePrice)}
                            </span>
                            <span className="font-mono-spec text-xs text-[#4B4F48]">
                              ~{item.prepMinutes} mnt
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={!item.isAvailable}
                            onClick={() => openItemModal(item)}
                            className="press-tactile min-h-11 rounded-[6px] border border-[#181A17] bg-transparent px-4 text-xs font-semibold text-[#181A17] hover:bg-[#181A17] hover:text-[#EFEBE3] disabled:border-[#CFC8BA] disabled:text-[#4B4F48]"
                          >
                            {item.isAvailable ? "Tambah" : "Stok Habis"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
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
            ? `${selectedItem.categoryName} / ~${selectedItem.prepMinutes} menit`
            : undefined
        }
        footer={
          selectedItem ? (
            <button
              type="button"
              onClick={handleAddSignatureFromModal}
              className="press-tactile flex min-h-12 w-full items-center justify-between rounded-[6px] bg-[#1B4D3E] px-4 text-sm font-semibold text-white hover:bg-[#13392D]"
            >
              <span>Masukkan ke Keranjang</span>
              <span className="font-mono-spec">
                {formatRupiah(modalUnitPrice * modalQty)}
              </span>
            </button>
          ) : undefined
        }
      >
        {selectedItem ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 border border-[#CFC8BA] bg-[#FAF8F4] p-3.5">
              <MenuPhoto
                src={selectedItem.visualKey}
                alt={selectedItem.name}
                className="h-24 w-24 shrink-0"
              />
              <p className="text-sm leading-relaxed text-[#4B4F48]">
                {selectedItem.description}
              </p>
            </div>

            {selectedItem.modifiers.map((group) => (
              <fieldset key={group.key} className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wider text-[#4B4F48]">
                  {group.label}
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.options.map((opt) => {
                    const active =
                      (selectedMods[group.key] || group.options[0]?.label) ===
                      opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          setSelectedMods((prev) => ({
                            ...prev,
                            [group.key]: opt.label,
                          }))
                        }
                        className={`press-tactile flex min-h-11 items-center justify-between rounded-[6px] border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#1B4D3E] bg-[#DDE9E2] text-[#181A17]"
                            : "border-[#CFC8BA] bg-[#FAF8F4] text-[#181A17] hover:bg-[#E3DDD2]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {opt.priceDelta > 0 ? (
                          <span className="font-mono-spec text-[#8B4519]">
                            +{formatRupiah(opt.priceDelta)}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="flex items-center justify-between border border-[#CFC8BA] bg-[#FAF8F4] px-4 py-3">
              <span className="text-sm font-semibold text-[#181A17]">Jumlah</span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="press-tactile flex h-11 w-11 items-center justify-center rounded-[6px] border border-[#CFC8BA] bg-[#EFEBE3] text-base font-semibold"
                >
                  -
                </button>
                <span className="font-mono-spec w-8 text-center text-sm font-semibold">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                  aria-label="Tambah jumlah"
                  className="press-tactile flex h-11 w-11 items-center justify-center rounded-[6px] border border-[#CFC8BA] bg-[#EFEBE3] text-base font-semibold"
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
