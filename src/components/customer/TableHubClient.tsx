"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CoffeeGlassCanvas,
  computeCoffeeTaste,
  TasteProfileRadar,
} from "@/components/builders/CoffeeGlassCanvas";
import {
  BowlCanvas,
  BowlTasteBars,
  computeBowlProfile,
} from "@/components/builders/BowlCanvas";
import { useTableCart } from "@/lib/client/cart-store";
import { formatRupiah, PAYMENT_STATUS_LABEL } from "@/lib/format";
import type {
  BowlRecipeConfig,
  BuilderComponentDTO,
  BuilderPresetDTO,
  CatalogMenuItem,
  CoffeeRecipeConfig,
  PaymentStatus,
  SavedRecipeCard,
} from "@/lib/types";
import {
  BowlIcon,
  CoffeeCupIcon,
  MenuPhoto,
  ReceiptIcon,
} from "@/components/icons/KalaIcons";
import { ModalDialog } from "@/components/ui/ModalDialog";

export type HubMode = "kopi" | "piring" | "menu";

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

const DEFAULT_COFFEE: CoffeeRecipeConfig = {
  vessel: "vessel_iced_reg",
  bean: "bean_house",
  shot: "shot_double",
  milk: "milk_fresh",
  milkRatio: "BALANCED",
  milkRatioPct: 60,
  syrup: "syrup_aren",
  sweetness: "sweet_75",
  sweetnessPct: 75,
  ice: "ice_normal",
  finishing: "finish_none",
  stirred: false,
  customName: "",
};

const DEFAULT_BOWL: BowlRecipeConfig = {
  base: "base_nasi_jeruk",
  protein: "prot_ayam_suwir",
  veg: "veg_orek_tempe",
  sauce: "sauce_korek",
  spice: "spice_1",
  egg: "egg_sunny_runny",
  toppings: ["top_kerupuk", "top_bawang"],
  portionSize: "REGULER",
  customName: "",
};

function pctToSweetCode(pct: number): string {
  if (pct <= 10) return "sweet_0";
  if (pct <= 35) return "sweet_25";
  if (pct <= 60) return "sweet_50";
  if (pct <= 85) return "sweet_75";
  return "sweet_100";
}

function pctToMilkRatio(pct: number): "LIGHT" | "BALANCED" | "CREAMY" {
  if (pct < 40) return "LIGHT";
  if (pct > 70) return "CREAMY";
  return "BALANCED";
}

function ChevronIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 7.5L10 12.5L15 7.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TableHubClient({
  tableCode,
  tableToken,
  initialMode = "kopi",
  showEditorialIntro = false,
}: {
  tableCode: string;
  tableToken: string;
  initialMode?: HubMode;
  showEditorialIntro?: boolean;
}) {
  const { addItem, savedRecipes, saveRecipeCard, deleteRecipeCard } =
    useTableCart();

  const [mode, setMode] = useState<HubMode>(initialMode);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [items, setItems] = useState<CatalogMenuItem[]>([]);
  const [allComponents, setAllComponents] = useState<BuilderComponentDTO[]>([]);
  const [allPresets, setAllPresets] = useState<BuilderPresetDTO[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Coffee state
  const [coffee, setCoffee] = useState<CoffeeRecipeConfig>(DEFAULT_COFFEE);
  const [coffeeConstraint, setCoffeeConstraint] = useState<string | null>(null);
  const [pourTrigger, setPourTrigger] = useState(1);
  const [stirTrigger, setStirTrigger] = useState(0);

  // Bowl state
  const [bowl, setBowl] = useState<BowlRecipeConfig>(DEFAULT_BOWL);

  // Menu state
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<CatalogMenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<Record<string, string>>({});
  const [modalQty, setModalQty] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [catRes, tableRes] = await Promise.all([
          fetch("/api/catalog"),
          tableToken
            ? fetch(
                `/api/tables/${encodeURIComponent(tableCode)}/verify?t=${encodeURIComponent(tableToken)}`
              )
            : Promise.resolve(null),
        ]);
        if (!catRes.ok) throw new Error("Gagal memuat katalog TEGUK.");
        const catData = await catRes.json();
        const tableData =
          tableRes && tableRes.ok ? await tableRes.json() : { recentOrders: [] };
        if (!active) return;
        setCategories(catData.categories || []);
        setItems(catData.items || []);
        setAllComponents(catData.components || []);
        setAllPresets(catData.presets || []);
        setRecentOrders(tableData.recentOrders || []);
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Gagal memuat data.");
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

  // Coffee derivations
  const coffeeComponents = useMemo(
    () => allComponents.filter((c) => c.builderType === "COFFEE"),
    [allComponents]
  );
  const coffeePresets = useMemo(
    () => allPresets.filter((p) => p.builderType === "COFFEE"),
    [allPresets]
  );
  const coffeeByCode = useMemo(
    () => new Map(coffeeComponents.map((c) => [c.code, c])),
    [coffeeComponents]
  );
  const coffeeByStep = (key: string) =>
    coffeeComponents.filter((c) => c.stepKey === key);

  const isHot =
    (coffeeByCode.get(coffee.vessel)?.visualMeta.temp as string) === "HOT";
  const isLargeCup =
    (coffeeByCode.get(coffee.vessel)?.visualMeta.size as string) === "LRG";
  const isBlack = Boolean(coffeeByCode.get(coffee.milk)?.visualMeta.isBlack);
  const shotIndex =
    coffee.shot === "shot_single" ? 1 : coffee.shot === "shot_triple" ? 3 : 2;

  function updateCoffee(patch: Partial<CoffeeRecipeConfig>, triggerPour = false) {
    setCoffeeConstraint(null);
    if (triggerPour) setPourTrigger((n) => n + 1);
    setCoffee((prev) => {
      const next: CoffeeRecipeConfig = { ...prev, ...patch };
      const nextIsHot =
        (coffeeByCode.get(next.vessel)?.visualMeta.temp as string) === "HOT";
      const adjusted: string[] = [];

      if (nextIsHot) {
        if (next.ice !== "ice_none") next.ice = "ice_none";
        if (coffeeByCode.get(next.bean)?.visualMeta.icedOnly) {
          next.bean = "bean_house";
          adjusted.push("Cold Brew dialihkan ke House Blend untuk cangkir panas");
        }
        if (coffeeByCode.get(next.milk)?.visualMeta.icedOnly) {
          next.milk = "milk_fresh";
          adjusted.push("Mixer dingin dialihkan ke Susu Segar");
        }
        if (coffeeByCode.get(next.finishing)?.visualMeta.icedOnly) {
          next.finishing = "finish_microfoam";
          adjusted.push("Topping dingin dialihkan ke Microfoam");
        }
      }
      if (
        coffeeByCode.get(next.milk)?.visualMeta.isBlack &&
        coffeeByCode.get(next.finishing)?.visualMeta.requiresMilk
      ) {
        next.finishing = "finish_none";
        adjusted.push("Microfoam dinonaktifkan untuk Kopi Hitam");
      }
      if (adjusted.length > 0) setCoffeeConstraint(`${adjusted.join(". ")}.`);
      return next;
    });
  }

  function setTempAndSize(temp: "ICED" | "HOT", size: "REG" | "LRG") {
    const code =
      temp === "ICED"
        ? size === "LRG"
          ? "vessel_iced_lrg"
          : "vessel_iced_reg"
        : size === "LRG"
          ? "vessel_hot_lrg"
          : "vessel_hot_reg";
    updateCoffee({ vessel: code }, true);
  }

  function applyCoffeePreset(preset: BuilderPresetDTO) {
    const map = preset.componentCodes;
    setCoffeeConstraint(null);
    setPourTrigger((n) => n + 1);
    const ratioPct = typeof map.milkRatioPct === "number" ? map.milkRatioPct : 60;
    const sweetPct = typeof map.sweetnessPct === "number" ? map.sweetnessPct : 75;
    setCoffee({
      vessel: (map.vessel as string) || DEFAULT_COFFEE.vessel,
      bean: (map.bean as string) || DEFAULT_COFFEE.bean,
      shot: (map.shot as string) || DEFAULT_COFFEE.shot,
      milk: (map.milk as string) || DEFAULT_COFFEE.milk,
      milkRatio: pctToMilkRatio(ratioPct),
      milkRatioPct: ratioPct,
      syrup: (map.syrup as string) || DEFAULT_COFFEE.syrup,
      sweetness: (map.sweetness as string) || pctToSweetCode(sweetPct),
      sweetnessPct: sweetPct,
      ice: (map.ice as string) || DEFAULT_COFFEE.ice,
      finishing: (map.finishing as string) || DEFAULT_COFFEE.finishing,
      stirred: false,
      customName: preset.name,
    });
  }

  const coffeePrice = useMemo(() => {
    const codes = [
      coffee.vessel,
      coffee.bean,
      coffee.shot,
      coffee.milk,
      coffee.syrup,
      coffee.sweetness,
      isHot ? "ice_none" : coffee.ice,
      coffee.finishing,
    ];
    return codes.reduce(
      (sum, code) => sum + (coffeeByCode.get(code)?.priceDelta || 0),
      0
    );
  }, [coffee, coffeeByCode, isHot]);

  const coffeeTaste = useMemo(
    () => computeCoffeeTaste(coffee, coffeeByCode),
    [coffee, coffeeByCode]
  );

  const coffeeSummary = useMemo(() => {
    const list = [
      coffeeByCode.get(coffee.vessel)?.name,
      coffeeByCode.get(coffee.bean)?.name,
      coffeeByCode.get(coffee.shot)?.name,
      coffeeByCode.get(coffee.milk)?.name,
      coffee.syrup !== "syrup_none" ? coffeeByCode.get(coffee.syrup)?.name : null,
      `Manis ${coffee.sweetnessPct ?? 75}%`,
      !isHot ? coffeeByCode.get(coffee.ice)?.name : null,
      coffee.finishing !== "finish_none"
        ? coffeeByCode.get(coffee.finishing)?.name
        : null,
      coffee.stirred ? "Aduk rata" : null,
    ];
    return list.filter(Boolean) as string[];
  }, [coffee, coffeeByCode, isHot]);

  function handleAddCoffeeToCart() {
    const cleanName = coffee.customName?.trim() || undefined;
    addItem({
      clientId: `custom-coffee-${Date.now()}`,
      itemType: "CUSTOM_COFFEE",
      station: "BARISTA",
      title: cleanName
        ? `Racik Kopi: ${cleanName}`
        : `Racik Kopi (${coffeeByCode.get(coffee.bean)?.name || "House Blend"})`,
      customRecipeName: cleanName,
      unitPrice: coffeePrice,
      quantity: 1,
      summaryLines: coffeeSummary,
      coffeeConfig: { ...coffee, customName: cleanName },
    });
    showToast(`${cleanName || "Racikan Kopi"} masuk keranjang.`);
  }

  function handleSaveCoffeeCard() {
    const cleanName = coffee.customName?.trim() || "Racikan Kopi TEGUK";
    saveRecipeCard({
      id: `coffee-${Date.now()}`,
      builderType: "COFFEE",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: coffeePrice,
      summary: coffeeSummary.join(" · "),
      coffeeConfig: { ...coffee, customName: cleanName },
    });
    showToast(`Resep "${cleanName}" tersimpan.`);
  }

  // Bowl derivations
  const bowlComponents = useMemo(
    () => allComponents.filter((c) => c.builderType === "BOWL"),
    [allComponents]
  );
  const bowlPresets = useMemo(
    () => allPresets.filter((p) => p.builderType === "BOWL"),
    [allPresets]
  );
  const bowlByCode = useMemo(
    () => new Map(bowlComponents.map((c) => [c.code, c])),
    [bowlComponents]
  );
  const bowlByStep = (key: string) =>
    bowlComponents.filter((c) => c.stepKey === key);

  function applyBowlPreset(preset: BuilderPresetDTO) {
    const map = preset.componentCodes;
    setBowl({
      base: (map.base as string) || DEFAULT_BOWL.base,
      protein: (map.protein as string) || DEFAULT_BOWL.protein,
      veg: (map.veg as string) || "veg_orek_tempe",
      sauce: (map.sauce as string) || DEFAULT_BOWL.sauce,
      spice: (map.spice as string) || DEFAULT_BOWL.spice,
      egg: (map.egg as string) || DEFAULT_BOWL.egg,
      toppings: Array.isArray(map.toppings) ? map.toppings : [],
      portionSize: "REGULER",
      customName: preset.name,
    });
  }

  function toggleBowlTopping(code: string) {
    setBowl((prev) => ({
      ...prev,
      toppings: prev.toppings.includes(code)
        ? prev.toppings.filter((c) => c !== code)
        : [...prev.toppings, code],
    }));
  }

  const bowlPrice = useMemo(() => {
    const codes = [
      bowl.base,
      bowl.protein,
      bowl.veg || "veg_none",
      bowl.sauce,
      bowl.spice,
      bowl.egg,
      ...bowl.toppings,
    ];
    const extra = bowl.portionSize === "JUMBO" ? 6000 : 0;
    return (
      codes.reduce((sum, code) => sum + (bowlByCode.get(code)?.priceDelta || 0), 0) +
      extra
    );
  }, [bowl, bowlByCode]);

  const bowlProfile = useMemo(
    () => computeBowlProfile(bowl, bowlByCode),
    [bowl, bowlByCode]
  );

  const bowlSummary = useMemo(() => {
    const lines = [
      `${bowlByCode.get(bowl.base)?.name || ""}${bowl.portionSize === "JUMBO" ? " (Jumbo)" : ""}`,
      bowlByCode.get(bowl.protein)?.name,
      bowl.veg && bowl.veg !== "veg_none" ? bowlByCode.get(bowl.veg)?.name : null,
      bowlByCode.get(bowl.sauce)?.name,
      bowlByCode.get(bowl.spice)?.name,
      bowl.egg !== "egg_none" ? bowlByCode.get(bowl.egg)?.name : null,
      ...bowl.toppings.map((c) => bowlByCode.get(c)?.name),
    ];
    return lines.filter(Boolean) as string[];
  }, [bowl, bowlByCode]);

  function handleAddBowlToCart() {
    const cleanName = bowl.customName?.trim() || undefined;
    addItem({
      clientId: `custom-bowl-${Date.now()}`,
      itemType: "CUSTOM_BOWL",
      station: "KITCHEN",
      title: cleanName
        ? `Piring Warung: ${cleanName}`
        : `Piring ${bowlByCode.get(bowl.protein)?.name || "Nusantara"}`,
      customRecipeName: cleanName,
      unitPrice: bowlPrice,
      quantity: 1,
      summaryLines: bowlSummary,
      bowlConfig: { ...bowl, customName: cleanName },
    });
    showToast(`${cleanName || "Piring Warung"} masuk keranjang.`);
  }

  function handleSaveBowlCard() {
    const cleanName = bowl.customName?.trim() || "Piring Warung TEGUK";
    saveRecipeCard({
      id: `bowl-${Date.now()}`,
      builderType: "BOWL",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: bowlPrice,
      summary: bowlSummary.join(" · "),
      bowlConfig: { ...bowl, customName: cleanName },
    });
    showToast(`Resep "${cleanName}" tersimpan.`);
  }

  // Menu derivations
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
      showToast(`"${card.name}" masuk keranjang.`);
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
      showToast(`"${card.name}" masuk keranjang.`);
    }
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-5 sm:px-8 sm:pt-7">
      {toastMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#232A26] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}

      {/* Minimalist Top Welcome + Hub Segmented Switcher */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          {showEditorialIntro ? (
            <img
              src="/images/hero-glasshouse.jpg"
              alt="Rumah kaca TEGUK di Pajajaran Indah Bogor"
              width={88}
              height={88}
              fetchPriority="high"
              className="hidden h-16 w-20 shrink-0 rounded-[14px] border border-[#E3DED5] object-cover sm:block"
            />
          ) : null}
          <div>
            <h1 className="font-display text-[clamp(1.65rem,3.2vw,2.25rem)] font-medium leading-[1.1] text-[#232A26]">
              Racik kopi, piring, atau pilih menu.
            </h1>
            <p className="mt-1 text-sm text-[#525E57]">
              Semua dalam satu layar meja. Bayar QRIS tanpa perlu ke kasir.
            </p>
          </div>
        </div>

        {/* Unified Hub Mode Switcher (3 Clear Destinations) */}
        <div
          role="tablist"
          aria-label="Mode pemesanan TEGUK"
          className="inline-grid w-full grid-cols-3 rounded-full border border-[#E3DED5] bg-[#F3EDE2] p-1 sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "kopi"}
            onClick={() => setMode("kopi")}
            className={`press-tactile inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold sm:text-sm ${
              mode === "kopi"
                ? "bg-[#356854] text-white shadow-sm"
                : "text-[#525E57] hover:text-[#232A26]"
            }`}
          >
            <CoffeeCupIcon className="h-4 w-4" />
            <span>Racik Kopi</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "piring"}
            onClick={() => setMode("piring")}
            className={`press-tactile inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold sm:text-sm ${
              mode === "piring"
                ? "bg-[#9A4E31] text-white shadow-sm"
                : "text-[#525E57] hover:text-[#232A26]"
            }`}
          >
            <BowlIcon className="h-4 w-4" />
            <span>Racik Piring</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "menu"}
            onClick={() => setMode("menu")}
            className={`press-tactile inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold sm:text-sm ${
              mode === "menu"
                ? "bg-[#232A26] text-white shadow-sm"
                : "text-[#525E57] hover:text-[#232A26]"
            }`}
          >
            <span>Menu ({items.length || 28})</span>
          </button>
        </div>
      </div>

      {/* Discreet Active Table Orders Strip (only shown when active orders exist) */}
      {recentOrders.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#E3DED5] bg-white px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#232A26]">
            <ReceiptIcon className="h-4 w-4 text-[#356854]" />
            <span>Pesanan aktif meja ini</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {recentOrders.slice(0, 3).map((ord) => (
              <Link
                key={ord.id}
                href={`/m/${encodeURIComponent(tableCode)}/pesanan/${encodeURIComponent(ord.id)}?t=${encodeURIComponent(tableToken)}`}
                className="font-mono-spec rounded-full bg-[#EAF2EC] px-3 py-1 font-medium text-[#232A26] hover:bg-[#DCEBE0]"
              >
                {ord.orderNumber} ({PAYMENT_STATUS_LABEL[ord.paymentStatus]})
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {/* Loading / Error State */}
      {loading ? (
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[460px] animate-pulse rounded-[24px] bg-[#EAF2EC] lg:col-span-5" />
          <div className="h-[460px] animate-pulse rounded-[24px] bg-[#F3EDE2] lg:col-span-7" />
        </div>
      ) : errorMsg ? (
        <div
          role="alert"
          className="mt-7 rounded-[18px] border border-[#A61E14]/30 bg-[#FAE8E6] p-6 text-sm text-[#A61E14]"
        >
          <p className="font-semibold">{errorMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="press-tactile mt-3 min-h-10 rounded-full bg-[#A61E14] px-4 text-xs font-semibold text-white"
          >
            Muat Ulang
          </button>
        </div>
      ) : null}

      {/* ====================================================================
          MODE 1: RACIK KOPI (Sunlit Pastel Sage Stage + Consolidated Controls)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "kopi" ? (
        <section
          aria-label="Racik Kopi"
          className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
        >
          {/* Left 5 Cols: Calm Sunlit Pastel Sage Glass Stage */}
          <aside className="rounded-[24px] border border-[#DCE6DF] bg-[#EAF2EC] p-5 sm:p-6 lg:sticky lg:top-20 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-medium text-[#232A26]">
                  {coffee.customName?.trim() || "Racikan Kopi Anda"}
                </h2>
                <p className="mt-0.5 text-xs text-[#49574F]">
                  {isHot ? "Panas" : "Dingin"} · {isLargeCup ? "350 ml" : "250 ml"} ·{" "}
                  {shotIndex} Shot
                </p>
              </div>
              <span className="font-mono-spec shrink-0 text-lg font-medium text-[#9A4E31]">
                {formatRupiah(coffeePrice)}
              </span>
            </div>

            <div className="my-2 flex justify-center">
              <CoffeeGlassCanvas
                config={coffee}
                componentsByCode={coffeeByCode}
                pourTrigger={pourTrigger}
                stirTrigger={stirTrigger}
                onUserStir={(stirred) =>
                  setCoffee((prev) =>
                    prev.stirred === stirred ? prev : { ...prev, stirred }
                  )
                }
              />
            </div>

            {/* Minimalist Direct Actions */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPourTrigger((n) => n + 1)}
                className="press-tactile min-h-11 rounded-full border border-[#CFDCD3] bg-white px-4 text-xs font-semibold text-[#232A26] hover:bg-[#FAF7F2]"
              >
                Tuang Espresso
              </button>
              <button
                type="button"
                onClick={() => {
                  setStirTrigger((n) => n + 1);
                  setCoffee((prev) => ({ ...prev, stirred: !prev.stirred }));
                }}
                aria-pressed={Boolean(coffee.stirred)}
                className={`press-tactile min-h-11 rounded-full px-4 text-xs font-semibold ${
                  coffee.stirred
                    ? "bg-[#356854] text-white"
                    : "border border-[#CFDCD3] bg-white text-[#232A26] hover:bg-[#FAF7F2]"
                }`}
              >
                {coffee.stirred ? "Pisahkan Lapisan" : "Aduk Gelas"}
              </button>
            </div>
          </aside>

          {/* Right 7 Cols: Consolidated Minimalist Controls + Progressive Disclosure */}
          <div className="space-y-6 lg:col-span-7">
            {/* 1-Tap Quick Presets */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {coffeePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyCoffeePreset(preset)}
                  className="press-tactile min-h-10 shrink-0 rounded-full border border-[#E3DED5] bg-white px-4 text-xs font-semibold text-[#232A26] hover:border-[#356854] hover:bg-[#EAF2EC]"
                >
                  {preset.name}
                </button>
              ))}
            </div>

            {coffeeConstraint ? (
              <p
                role="status"
                className="rounded-[12px] bg-[#F7ECE6] px-4 py-2.5 text-xs font-medium text-[#5B4A42]"
              >
                {coffeeConstraint}
              </p>
            ) : null}

            {/* Consolidated Group 1: Sajian & Biji */}
            <div className="space-y-3 rounded-[20px] border border-[#E3DED5] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  1. Sajian &amp; Biji Kopi
                </h3>
                <div className="flex gap-1.5">
                  <div className="inline-flex rounded-full bg-[#F3EDE2] p-0.5">
                    {(["ICED", "HOT"] as const).map((t) => {
                      const active = (t === "HOT") === isHot;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            setTempAndSize(t, isLargeCup ? "LRG" : "REG")
                          }
                          className={`press-tactile min-h-9 rounded-full px-3.5 text-xs font-semibold ${
                            active
                              ? "bg-[#356854] text-white"
                              : "text-[#525E57]"
                          }`}
                        >
                          {t === "ICED" ? "Dingin" : "Panas"}
                        </button>
                      );
                    })}
                  </div>
                  <div className="inline-flex rounded-full bg-[#F3EDE2] p-0.5">
                    {(["REG", "LRG"] as const).map((sz) => {
                      const active = (sz === "LRG") === isLargeCup;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setTempAndSize(isHot ? "HOT" : "ICED", sz)
                          }
                          className={`press-tactile min-h-9 rounded-full px-3 text-xs font-semibold ${
                            active
                              ? "bg-[#232A26] text-white"
                              : "text-[#525E57]"
                          }`}
                        >
                          {sz === "REG" ? "Reguler" : "Besar"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {coffeeByStep("bean").map((opt) => {
                  const active = coffee.bean === opt.code;
                  const disabled =
                    !opt.isAvailable ||
                    (isHot && Boolean(opt.visualMeta.icedOnly));
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => updateCoffee({ bean: opt.code }, true)}
                      className={`press-tactile flex min-h-14 items-center justify-between gap-2 rounded-[14px] border px-3.5 py-2.5 text-left ${
                        active
                          ? "border-[#356854] bg-[#EAF2EC]"
                          : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                      } disabled:opacity-45`}
                    >
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[#232A26]">
                          {opt.name}
                        </span>
                        <span className="block truncate text-[11px] text-[#525E57]">
                          {opt.subtitle}
                        </span>
                      </div>
                      {opt.priceDelta > 0 ? (
                        <span className="font-mono-spec shrink-0 text-[11px] font-medium text-[#9A4E31]">
                          +{opt.priceDelta / 1000}rb
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Consolidated Group 2: Susu / Mixer & Pemanis */}
            <div className="space-y-4 rounded-[20px] border border-[#E3DED5] bg-white p-5">
              <div>
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  2. Susu / Mixer
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {coffeeByStep("milk").map((opt) => {
                    const active = coffee.milk === opt.code;
                    const disabled =
                      !opt.isAvailable ||
                      (isHot && Boolean(opt.visualMeta.icedOnly));
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => updateCoffee({ milk: opt.code }, true)}
                        className={`press-tactile inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                            : "border-[#E3DED5] bg-[#FAF7F2] text-[#232A26] hover:bg-[#F3EDE2]"
                        } disabled:opacity-45`}
                      >
                        {opt.visualHex !== "transparent" ? (
                          <span
                            className="h-3 w-3 rounded-full border border-[#232A26]/20"
                            style={{ backgroundColor: opt.visualHex }}
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>{opt.name}</span>
                        {opt.priceDelta > 0 ? (
                          <span className="font-mono-spec text-[11px] text-[#9A4E31]">
                            +{opt.priceDelta / 1000}rb
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#F0ECE4] pt-4">
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  3. Pemanis &amp; Topping
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {coffeeByStep("syrup").map((opt) => {
                    const active = coffee.syrup === opt.code;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.isAvailable}
                        onClick={() => updateCoffee({ syrup: opt.code })}
                        className={`press-tactile inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6] text-[#232A26]"
                            : "border-[#E3DED5] bg-[#FAF7F2] text-[#232A26] hover:bg-[#F3EDE2]"
                        } disabled:opacity-45`}
                      >
                        <span>{opt.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {coffeeByStep("finishing").map((opt) => {
                    const active = coffee.finishing === opt.code;
                    const disabled =
                      !opt.isAvailable ||
                      (isHot && Boolean(opt.visualMeta.icedOnly)) ||
                      (isBlack && Boolean(opt.visualMeta.requiresMilk));
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => updateCoffee({ finishing: opt.code })}
                        className={`press-tactile inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                            : "border-[#E3DED5] bg-white text-[#525E57] hover:bg-[#FAF7F2]"
                        } disabled:opacity-45`}
                      >
                        <span>{opt.name}</span>
                        {opt.priceDelta > 0 ? (
                          <span className="font-mono-spec text-[11px] text-[#9A4E31]">
                            +{opt.priceDelta / 1000}rb
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Progressive Disclosure 1: Precision Takaran Sliders */}
            <details className="pastel-disclosure rounded-[18px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-13 items-center justify-between px-5 py-3.5 text-sm font-semibold text-[#232A26]">
                <span>
                  Atur Takaran Presisi ({shotIndex} Shot · Manis{" "}
                  {coffee.sweetnessPct ?? 75}%)
                </span>
                <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
              </summary>
              <div className="space-y-4 border-t border-[#F0ECE4] px-5 py-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#232A26]">
                    <label htmlFor="hub-slider-shot">Kekuatan Espresso</label>
                    <span className="font-mono-spec text-[#9A4E31]">
                      {shotIndex} Shot
                    </span>
                  </div>
                  <input
                    id="hub-slider-shot"
                    type="range"
                    min={1}
                    max={3}
                    step={1}
                    value={shotIndex}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateCoffee(
                        {
                          shot:
                            val === 1
                              ? "shot_single"
                              : val === 3
                                ? "shot_triple"
                                : "shot_double",
                        },
                        true
                      );
                    }}
                    className="teguk-slider mt-2 w-full"
                  />
                </div>

                {!isBlack ? (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#232A26]">
                      <label htmlFor="hub-slider-milk">Rasio Susu / Mixer</label>
                      <span className="font-mono-spec text-[#356854]">
                        {coffee.milkRatioPct ?? 60}%
                      </span>
                    </div>
                    <input
                      id="hub-slider-milk"
                      type="range"
                      min={20}
                      max={90}
                      step={5}
                      value={coffee.milkRatioPct ?? 60}
                      onChange={(e) => {
                        const pct = Number(e.target.value);
                        updateCoffee({
                          milkRatioPct: pct,
                          milkRatio: pctToMilkRatio(pct),
                        });
                      }}
                      className="teguk-slider mt-2 w-full"
                    />
                  </div>
                ) : null}

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#232A26]">
                    <label htmlFor="hub-slider-sweet">Level Kemanisan</label>
                    <span className="font-mono-spec text-[#9A4E31]">
                      {coffee.sweetnessPct ?? 75}%
                    </span>
                  </div>
                  <input
                    id="hub-slider-sweet"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={coffee.sweetnessPct ?? 75}
                    onChange={(e) => {
                      const pct = Number(e.target.value);
                      updateCoffee({
                        sweetnessPct: pct,
                        sweetness: pctToSweetCode(pct),
                      });
                    }}
                    className="teguk-slider mt-2 w-full"
                  />
                </div>

                {!isHot ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-semibold text-[#232A26]">
                      Takaran Es Batu
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {coffeeByStep("ice").map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateCoffee({ ice: opt.code })}
                          className={`press-tactile min-h-9 rounded-full border px-3 text-xs font-semibold ${
                            coffee.ice === opt.code
                              ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                              : "border-[#E3DED5] bg-[#FAF7F2] text-[#525E57]"
                          }`}
                        >
                          {opt.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </details>

            {/* Progressive Disclosure 2: Profil Rasa, Kalori & Nama Resep */}
            <details className="pastel-disclosure rounded-[18px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-13 items-center justify-between px-5 py-3.5 text-sm font-semibold text-[#232A26]">
                <span>
                  Profil Rasa, Kalori (~{coffeeTaste.totalKcal} kkal) &amp; Simpan
                  Resep
                </span>
                <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
              </summary>
              <div className="space-y-4 border-t border-[#F0ECE4] px-5 py-4">
                <TasteProfileRadar
                  metrics={coffeeTaste.metrics}
                  sensorySummary={coffeeTaste.sensorySummary}
                  kcal={coffeeTaste.totalKcal}
                />
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="coffee-recipe-name"
                      className="block text-xs font-semibold text-[#232A26]"
                    >
                      Nama racikan Anda (opsional)
                    </label>
                    <input
                      id="coffee-recipe-name"
                      type="text"
                      maxLength={48}
                      value={coffee.customName || ""}
                      onChange={(e) =>
                        updateCoffee({ customName: e.target.value })
                      }
                      placeholder="Contoh: Aren Oat Sore"
                      className="mt-1 min-h-11 w-full rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] px-3.5 text-sm text-[#232A26]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveCoffeeCard}
                    className="press-tactile min-h-11 rounded-[12px] border border-[#E3DED5] bg-[#EAF2EC] px-4 text-xs font-semibold text-[#232A26] hover:bg-[#DCEBE0]"
                  >
                    Simpan Resep
                  </button>
                </div>
              </div>
            </details>

            {/* Primary Add Action */}
            <div className="flex items-center justify-between gap-4 rounded-[20px] border border-[#DCE6DF] bg-[#EAF2EC] p-4">
              <div>
                <p className="text-xs text-[#49574F]">Total Racikan Kopi</p>
                <p className="font-mono-spec text-lg font-medium text-[#232A26]">
                  {formatRupiah(coffeePrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCoffeeToCart}
                className="press-tactile min-h-12 rounded-full bg-[#356854] px-6 text-sm font-semibold text-white hover:bg-[#295242]"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ====================================================================
          MODE 2: RACIK PIRING (Sunlit Pastel Peach Stage + Organic Cutouts)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "piring" ? (
        <section
          aria-label="Racik Piring Warung"
          className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
        >
          {/* Left 5 Cols: Sunlit Pastel Peach Plating Stage */}
          <aside className="rounded-[24px] border border-[#EBDDD5] bg-[#F7ECE6] p-5 sm:p-6 lg:sticky lg:top-20 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-medium text-[#232A26]">
                  {bowl.customName?.trim() || "Piring Prasmanan Anda"}
                </h2>
                <p className="mt-0.5 text-xs text-[#5B4A42]">
                  Ketuk sayur atau telur di piring untuk melepas
                </p>
              </div>
              <span className="font-mono-spec shrink-0 text-lg font-medium text-[#9A4E31]">
                {formatRupiah(bowlPrice)}
              </span>
            </div>

            <div className="my-5 flex justify-center">
              <BowlCanvas
                config={bowl}
                componentsByCode={bowlByCode}
                onClearSlot={(slot) =>
                  setBowl((prev) => ({
                    ...prev,
                    [slot]: slot === "veg" ? "veg_none" : "egg_none",
                  }))
                }
              />
            </div>

            {/* Reguler / Jumbo Switch */}
            <div className="grid grid-cols-2 rounded-full border border-[#E5D4CA] bg-white p-1">
              {(["REGULER", "JUMBO"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setBowl((prev) => ({ ...prev, portionSize: sz }))}
                  className={`press-tactile min-h-10 rounded-full px-3 text-xs font-semibold ${
                    (bowl.portionSize || "REGULER") === sz
                      ? "bg-[#9A4E31] text-white"
                      : "text-[#5B4A42]"
                  }`}
                >
                  {sz === "REGULER" ? "Porsi Reguler" : "Porsi Jumbo (+6rb)"}
                </button>
              ))}
            </div>
          </aside>

          {/* Right 7 Cols: Consolidated Minimalist Etalase Controls */}
          <div className="space-y-6 lg:col-span-7">
            {/* Quick Warung Combos */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {bowlPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyBowlPreset(preset)}
                  className="press-tactile min-h-10 shrink-0 rounded-full border border-[#E3DED5] bg-white px-4 text-xs font-semibold text-[#232A26] hover:border-[#9A4E31] hover:bg-[#F7ECE6]"
                >
                  {preset.name}
                </button>
              ))}
            </div>

            {/* 1. Nasi / Mie */}
            <div className="space-y-3 rounded-[20px] border border-[#E3DED5] bg-white p-5">
              <h3 className="font-display text-base font-medium text-[#232A26]">
                1. Pilih Nasi atau Mie
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {bowlByStep("base").map((opt) => {
                  const active = bowl.base === opt.code;
                  const img = opt.visualMeta.imagePath as string | undefined;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!opt.isAvailable}
                      onClick={() => setBowl((prev) => ({ ...prev, base: opt.code }))}
                      className={`photo-zoom-frame press-tactile flex min-h-16 items-center gap-3 overflow-hidden rounded-[14px] border p-2 text-left ${
                        active
                          ? "border-[#9A4E31] bg-[#F7ECE6]"
                          : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                      }`}
                    >
                      {img ? (
                        <img
                          src={img}
                          alt={opt.name}
                          width={52}
                          height={52}
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-[10px] object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-[#232A26]">
                          {opt.name}
                        </span>
                        <span className="font-mono-spec text-[11px] text-[#9A4E31]">
                          {formatRupiah(opt.priceDelta)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Lauk Utama */}
            <div className="space-y-3 rounded-[20px] border border-[#E3DED5] bg-white p-5">
              <h3 className="font-display text-base font-medium text-[#232A26]">
                2. Etalase Lauk Utama
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {bowlByStep("protein").map((opt) => {
                  const active = bowl.protein === opt.code;
                  const img = opt.visualMeta.imagePath as string | undefined;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!opt.isAvailable}
                      onClick={() =>
                        setBowl((prev) => ({ ...prev, protein: opt.code }))
                      }
                      className={`photo-zoom-frame press-tactile flex min-h-20 items-center gap-3 overflow-hidden rounded-[14px] border p-2.5 text-left ${
                        active
                          ? "border-[#9A4E31] bg-[#F7ECE6]"
                          : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                      }`}
                    >
                      {img ? (
                        <img
                          src={img}
                          alt={opt.name}
                          width={64}
                          height={64}
                          loading="lazy"
                          className="h-14 w-14 shrink-0 rounded-[10px] object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-1.5">
                          <span className="truncate text-xs font-semibold text-[#232A26]">
                            {opt.name}
                          </span>
                          <span className="font-mono-spec shrink-0 text-[11px] text-[#9A4E31]">
                            +{opt.priceDelta / 1000}rb
                          </span>
                        </div>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] text-[#525E57]">
                          {opt.subtitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Sayur & Sambal */}
            <div className="space-y-4 rounded-[20px] border border-[#E3DED5] bg-white p-5">
              <div>
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  3. Sayur Pendamping &amp; Sambal
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {bowlByStep("veg").map((opt) => {
                    const active = (bowl.veg || "veg_none") === opt.code;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setBowl((prev) => ({ ...prev, veg: opt.code }))
                        }
                        className={`press-tactile min-h-10 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                            : "border-[#E3DED5] bg-[#FAF7F2] text-[#232A26] hover:bg-[#F3EDE2]"
                        }`}
                      >
                        {opt.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#F0ECE4] pt-3.5">
                <div className="flex flex-wrap gap-2">
                  {bowlByStep("sauce").map((opt) => {
                    const active = bowl.sauce === opt.code;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setBowl((prev) => ({ ...prev, sauce: opt.code }))
                        }
                        className={`press-tactile min-h-10 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6] text-[#232A26]"
                            : "border-[#E3DED5] bg-[#FAF7F2] text-[#525E57] hover:bg-[#F3EDE2]"
                        }`}
                      >
                        {opt.name}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-semibold text-[#525E57]">
                    Pedas:
                  </span>
                  {bowlByStep("spice").map((opt, idx) => {
                    const active = bowl.spice === opt.code;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setBowl((prev) => ({ ...prev, spice: opt.code }))
                        }
                        className={`press-tactile min-h-9 rounded-full border px-3 text-xs font-semibold ${
                          active
                            ? "border-[#A61E14] bg-[#FAE8E6] text-[#A61E14]"
                            : "border-[#E3DED5] bg-white text-[#525E57]"
                        }`}
                      >
                        Lv {idx}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Progressive Disclosure 1: Telur & Kerupuk */}
            <details className="pastel-disclosure rounded-[18px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-13 items-center justify-between px-5 py-3.5 text-sm font-semibold text-[#232A26]">
                <span>Tambah Telur, Perkedel &amp; Kerupuk</span>
                <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
              </summary>
              <div className="space-y-4 border-t border-[#F0ECE4] px-5 py-4">
                <div className="flex flex-wrap gap-2">
                  {bowlByStep("egg").map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setBowl((prev) => ({ ...prev, egg: opt.code }))
                      }
                      className={`press-tactile min-h-10 rounded-full border px-3.5 text-xs font-semibold ${
                        bowl.egg === opt.code
                          ? "border-[#9A4E31] bg-[#F7ECE6] text-[#232A26]"
                          : "border-[#E3DED5] bg-[#FAF7F2] text-[#232A26]"
                      }`}
                    >
                      {opt.name}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#F0ECE4] pt-3">
                  {bowlByStep("topping").map((opt) => {
                    const active = bowl.toppings.includes(opt.code);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleBowlTopping(opt.code)}
                        aria-pressed={active}
                        className={`press-tactile min-h-10 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                            : "border-[#E3DED5] bg-white text-[#525E57]"
                        }`}
                      >
                        {opt.name} (+{opt.priceDelta / 1000}rb)
                      </button>
                    );
                  })}
                </div>
              </div>
            </details>

            {/* Progressive Disclosure 2: Karakter Rasa & Nama Piring */}
            <details className="pastel-disclosure rounded-[18px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-13 items-center justify-between px-5 py-3.5 text-sm font-semibold text-[#232A26]">
                <span>
                  Karakter Rasa, Kalori (~{bowlProfile.totalKcal} kkal) &amp;
                  Nama Piring
                </span>
                <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
              </summary>
              <div className="space-y-4 border-t border-[#F0ECE4] px-5 py-4">
                <BowlTasteBars
                  metrics={bowlProfile.metrics}
                  kcal={bowlProfile.totalKcal}
                />
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="bowl-recipe-name"
                      className="block text-xs font-semibold text-[#232A26]"
                    >
                      Beri nama piring ini (opsional)
                    </label>
                    <input
                      id="bowl-recipe-name"
                      type="text"
                      maxLength={48}
                      value={bowl.customName || ""}
                      onChange={(e) =>
                        setBowl((prev) => ({ ...prev, customName: e.target.value }))
                      }
                      placeholder="Contoh: Warteg Cumi Jumbo"
                      className="mt-1 min-h-11 w-full rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] px-3.5 text-sm text-[#232A26]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveBowlCard}
                    className="press-tactile min-h-11 rounded-[12px] border border-[#E3DED5] bg-[#F7ECE6] px-4 text-xs font-semibold text-[#232A26] hover:bg-[#F0DFD5]"
                  >
                    Simpan Resep
                  </button>
                </div>
              </div>
            </details>

            {/* Primary Add Action */}
            <div className="flex items-center justify-between gap-4 rounded-[20px] border border-[#EBDDD5] bg-[#F7ECE6] p-4">
              <div>
                <p className="text-xs text-[#5B4A42]">Total Piring Warung</p>
                <p className="font-mono-spec text-lg font-medium text-[#232A26]">
                  {formatRupiah(bowlPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBowlToCart}
                className="press-tactile min-h-12 rounded-full bg-[#9A4E31] px-6 text-sm font-semibold text-white hover:bg-[#803F26]"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ====================================================================
          MODE 3: MENU SIAP SAJI (Minimalist Airy 2-Column Catalog)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "menu" ? (
        <section aria-label="Menu Siap Saji" className="mt-6 space-y-6">
          {/* Saved Recipes (only shown when user has saved recipes) */}
          {savedRecipes.length > 0 ? (
            <div className="rounded-[20px] border border-[#E3DED5] bg-[#F3EDE2] p-4">
              <p className="text-xs font-semibold text-[#232A26]">
                Kartu Resep Tersimpan
              </p>
              <div className="mt-2.5 flex gap-3 overflow-x-auto pb-1">
                {savedRecipes.map((card) => (
                  <div
                    key={card.id}
                    className="flex min-w-56 flex-col justify-between rounded-[14px] border border-[#E3DED5] bg-white p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#232A26]">
                          {card.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteRecipeCard(card.id)}
                          className="text-[11px] text-[#525E57] hover:text-[#A61E14]"
                        >
                          Hapus
                        </button>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#525E57]">
                        {card.summary}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-mono-spec text-xs font-medium text-[#9A4E31]">
                        {formatRupiah(card.estimatedPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReorderSavedRecipe(card)}
                        className="press-tactile min-h-9 rounded-full bg-[#356854] px-3 text-[11px] font-semibold text-white"
                      >
                        Pesan Lagi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Calm Search + Pastel Category Pills */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Kategori menu"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
                className={`press-tactile min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold ${
                  activeCategory === "all"
                    ? "bg-[#232A26] text-white"
                    : "border border-[#E3DED5] bg-white text-[#525E57] hover:bg-[#EAF2EC]"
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
                  className={`press-tactile min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold ${
                    activeCategory === cat.slug
                      ? "bg-[#232A26] text-white"
                      : "border border-[#E3DED5] bg-white text-[#525E57] hover:bg-[#EAF2EC]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="w-full shrink-0 lg:w-64">
              <label htmlFor="hub-menu-search" className="sr-only">
                Cari menu
              </label>
              <input
                id="hub-menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kopi, nasi, cireng..."
                className="min-h-11 w-full rounded-full border border-[#E3DED5] bg-white px-4 text-sm text-[#232A26] placeholder:text-[#525E57]"
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#E3DED5] bg-white p-10 text-center">
              <p className="font-display text-lg font-medium text-[#232A26]">
                Menu tidak ditemukan
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                }}
                className="press-tactile mt-3 min-h-10 rounded-full bg-[#EAF2EC] px-4 text-xs font-semibold text-[#232A26]"
              >
                Tampilkan Semua Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredItems.map((item, idx) => (
                <article
                  key={item.id}
                  className={`photo-zoom-frame flex items-center gap-4 rounded-[18px] border border-[#E3DED5] bg-white p-3.5 ${
                    item.isAvailable ? "" : "opacity-60"
                  }`}
                >
                  <div className="shrink-0 overflow-hidden rounded-[14px]">
                    <MenuPhoto
                      src={item.visualKey}
                      alt={item.name}
                      priority={idx < 10}
                      className="h-22 w-22 sm:h-24 sm:w-24"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-medium leading-snug text-[#232A26]">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#525E57]">
                        {item.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-spec text-sm font-medium text-[#9A4E31]">
                        {formatRupiah(item.basePrice)}
                      </span>
                      <button
                        type="button"
                        disabled={!item.isAvailable}
                        onClick={() => openItemModal(item)}
                        className="press-tactile min-h-10 rounded-full bg-[#EAF2EC] px-4 text-xs font-semibold text-[#232A26] hover:bg-[#356854] hover:text-white disabled:opacity-50"
                      >
                        {item.isAvailable ? "Tambah" : "Habis"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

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
              className="press-tactile flex min-h-12 w-full items-center justify-between rounded-full bg-[#356854] px-5 text-sm font-semibold text-white hover:bg-[#295242]"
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
            <div className="flex items-center gap-4 rounded-[16px] border border-[#E3DED5] bg-white p-3.5">
              <MenuPhoto
                src={selectedItem.visualKey}
                alt={selectedItem.name}
                className="h-22 w-22 shrink-0"
              />
              <p className="text-sm leading-relaxed text-[#525E57]">
                {selectedItem.description}
              </p>
            </div>

            {selectedItem.modifiers.map((group) => (
              <fieldset key={group.key} className="space-y-2">
                <legend className="text-xs font-semibold text-[#232A26]">
                  {group.label}
                </legend>
                <div className="flex flex-wrap gap-2">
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
                        className={`press-tactile min-h-10 rounded-full border px-4 text-xs font-semibold ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC] text-[#232A26]"
                            : "border-[#E3DED5] bg-white text-[#525E57]"
                        }`}
                      >
                        {opt.label}
                        {opt.priceDelta > 0 ? ` (+${opt.priceDelta / 1000}rb)` : ""}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="flex items-center justify-between rounded-[14px] border border-[#E3DED5] bg-white px-4 py-2.5">
              <span className="text-sm font-semibold text-[#232A26]">Jumlah</span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#E3DED5] bg-[#FAF7F2] font-semibold"
                >
                  -
                </button>
                <span className="font-mono-spec w-7 text-center text-sm font-semibold">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                  aria-label="Tambah jumlah"
                  className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#E3DED5] bg-[#FAF7F2] font-semibold"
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
