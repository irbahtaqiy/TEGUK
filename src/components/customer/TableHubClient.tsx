"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { computeCoffeeTaste } from "@/components/builders/CoffeeGlassCanvas";
import {
  BowlCanvas,
  computeBowlProfile,
  getCutoutPath,
} from "@/components/builders/BowlCanvas";
import { PastelArcGauge } from "@/components/builders/PastelArcGauge";
import { CoffeeIngredientGlyph } from "@/components/builders/IngredientVisualTile";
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
  CheckMarkIcon,
  CoffeeCupIcon,
  MenuPhoto,
  ReceiptIcon,
} from "@/components/icons/KalaIcons";
import { ModalDialog } from "@/components/ui/ModalDialog";

const CoffeeGlass3D = dynamic(
  () =>
    import("@/components/builders/CoffeeGlass3D").then((m) => m.CoffeeGlass3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[328px] w-full max-w-[360px] items-center justify-center sm:h-[348px]">
        <div className="h-52 w-32 animate-pulse rounded-[28px] bg-white/60" />
      </div>
    ),
  }
);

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

const COFFEE_PRESET_PHOTOS: Record<string, string> = {
  "Es Kopi Teguk Aren": "/images/menu/es-kopi-aren.jpg",
  "Es Kopi Se-trong Jelly": "/images/menu/kopi-setrong-jelly.jpg",
  "Kopi Susu Oat Almond": "/images/menu/kopi-oat-almond.jpg",
  "Kopi Jeruk Coldbrew": "/images/menu/kopi-jeruk-coldbrew.jpg",
};

const BOWL_PRESET_PHOTOS: Record<string, string> = {
  "Nasi Merem Melek Ayam": "/images/menu/nasi-merem-melek.jpg",
  "Paket Warteg Cumi Pete": "/images/lauk/tray-cumi-pete.jpg",
  "Piring Oseng Mercon Daging": "/images/menu/nasi-tongseng-mercon.jpg",
  "Nasi Ayam Lengkuas Komplit": "/images/lauk/tray-ayam-suwir.jpg",
};

const CATEGORY_PHOTOS: Record<string, string> = {
  all: "/images/menu/es-kopi-aren.jpg",
  "seri-kopi-teguk": "/images/menu/es-kopi-aren.jpg",
  "seri-nabati": "/images/menu/kopi-oat-almond.jpg",
  "bukan-kopi": "/images/menu/non-kopi-matcha.jpg",
  "warung-utama": "/images/menu/nasi-merem-melek.jpg",
  "cemilan-teman-ngopi": "/images/menu/cemilan-cireng-pisang.jpg",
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

function shortLabel(name: string): string {
  return name
    .replace("Susu Segar Full Cream", "Susu Segar")
    .replace("Oat & Almond Blend (Nabati)", "Oat Almond")
    .replace("Perasan Jeruk Segar", "Jeruk Segar")
    .replace("Air Soda Tonic", "Soda Tonic")
    .replace("Tanpa Susu (Black)", "Hitam / Black")
    .replace("Gula Aren Organik", "Gula Aren")
    .replace("Madu Hutan (Sayang)", "Madu Hutan")
    .replace("Puree Durian Medan", "Durian Medan")
    .replace("Ekstrak Pandan Wangi", "Pandan Wangi")
    .replace("Polos Tanpa Topping", "Polos")
    .replace("Coffee Jelly Kenyal", "Coffee Jelly")
    .replace("Sea Salt Cold Foam", "Cold Foam")
    .replace("Steamed Microfoam", "Microfoam")
    .replace("House Blend Teguk", "House Blend")
    .replace("Arabika Gayo Honey", "Gayo Honey")
    .replace("Toraja Sapan Se-trong", "Toraja Se-trong")
    .replace("Cold Brew 16 Jam", "Cold Brew")
    .replace("Ayam Suwir Kemangi", "Ayam Suwir")
    .replace("Ayam Goreng Lengkuas", "Ayam Lengkuas")
    .replace("Tongkol Balado Merah", "Tongkol Balado")
    .replace("Cumi Asin Pete Balado", "Cumi Pete")
    .replace("Oseng Daging Mercon", "Oseng Mercon")
    .replace("Nasi Goreng Merem Melek", "Nasi Merem")
    .replace("Mie Tek-Tek Nyemek", "Mie Nyemek")
    .replace("Nasi Daun Jeruk", "Nasi Jeruk")
    .replace("Nasi Putih Pulen", "Nasi Putih")
    .replace("Orek Tempe Basah", "Orek Tempe")
    .replace("Tumis Buncis & Kentang", "Tumis Buncis")
    .replace("Jukut Goreng Krispi", "Jukut Krispi")
    .replace("Tanpa Sayur Tambahan", "Tanpa Sayur")
    .replace("Sambal Bawang Korek", "Sambal Korek")
    .replace("Sambal Ijo Padang", "Sambal Ijo")
    .replace("Sambal Matah Kecombrang", "Sambal Matah")
    .replace("Bumbu Oseng Kecap", "Oseng Kecap")
    .replace("Telur Mata Sapi (1/2 Matang)", "Telur Mata Sapi")
    .replace("Telur Balado Utuh", "Telur Balado")
    .replace("Perkedel Kentang (1 pc)", "Perkedel")
    .replace("Tanpa Telur", "Polos");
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
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Catalog state
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [items, setItems] = useState<CatalogMenuItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrderDTO[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<CatalogMenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<Record<string, string>>({});
  const [modalQty, setModalQty] = useState(1);

  // Coffee builder state
  const [coffeeComponents, setCoffeeComponents] = useState<BuilderComponentDTO[]>([]);
  const [coffeePresets, setCoffeePresets] = useState<BuilderPresetDTO[]>([]);
  const [coffee, setCoffee] = useState<CoffeeRecipeConfig>(DEFAULT_COFFEE);
  const [pourTrigger, setPourTrigger] = useState(0);
  const [stirTrigger, setStirTrigger] = useState(0);
  const [coffeeConstraint, setCoffeeConstraint] = useState<string | null>(null);
  const [coffeeStatusPill, setCoffeeStatusPill] = useState("Siap diracik · Putar gelas 360°");

  // Bowl builder state
  const [bowlComponents, setBowlComponents] = useState<BuilderComponentDTO[]>([]);
  const [bowlPresets, setBowlPresets] = useState<BuilderPresetDTO[]>([]);
  const [bowl, setBowl] = useState<BowlRecipeConfig>(DEFAULT_BOWL);
  const [bowlStatusPill, setBowlStatusPill] = useState("Nasi Daun Jeruk & Ayam Suwir siap");

  useEffect(() => {
    let active = true;
    async function loadAll() {
      try {
        const res = await fetch("/api/catalog", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error || "Gagal memuat katalog TEGUK.");
        } else {
          setCategories(data.categories || []);
          setItems(data.items || []);
          setCoffeeComponents(
            (data.components || []).filter(
              (c: BuilderComponentDTO) => c.builderType === "COFFEE"
            )
          );
          setCoffeePresets(
            (data.presets || []).filter(
              (p: BuilderPresetDTO) => p.builderType === "COFFEE"
            )
          );
          setBowlComponents(
            (data.components || []).filter(
              (c: BuilderComponentDTO) => c.builderType === "BOWL"
            )
          );
          setBowlPresets(
            (data.presets || []).filter(
              (p: BuilderPresetDTO) => p.builderType === "BOWL"
            )
          );
        }
      } catch {
        if (active) setErrorMsg("Koneksi ke server terputus.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadOrders() {
      if (!tableCode || !tableToken) return;
      try {
        const res = await fetch(
          `/api/tables/${encodeURIComponent(tableCode)}/verify?t=${encodeURIComponent(tableToken)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (active) setRecentOrders(data.recentOrders || []);
      } catch {
        // Non-blocking
      }
    }
    loadOrders();
    return () => {
      active = false;
    };
  }, [tableCode, tableToken]);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  }

  // Coffee derivations
  const coffeeByCode = useMemo(() => {
    const map = new Map<string, BuilderComponentDTO>();
    for (const c of coffeeComponents) map.set(c.code, c);
    return map;
  }, [coffeeComponents]);

  const coffeeByStep = (step: string) =>
    coffeeComponents.filter((c) => c.stepKey === step);

  const isHot = (coffeeByCode.get(coffee.vessel)?.visualMeta.temp as string) === "HOT";
  const isLargeCup =
    (coffeeByCode.get(coffee.vessel)?.visualMeta.size as string) === "LRG";
  const isBlack = Boolean(coffeeByCode.get(coffee.milk)?.visualMeta.isBlack);
  const isSparkling = Boolean(coffeeByCode.get(coffee.milk)?.visualMeta.isSparkling);
  const isCitrus = Boolean(coffeeByCode.get(coffee.milk)?.visualMeta.isCitrus);
  const shotIndex =
    coffee.shot === "shot_single" ? 1 : coffee.shot === "shot_triple" ? 3 : 2;

  // Dynamic mood pastel palette adapting to active drink recipe (ala Machi & Victoria Grinevich)
  const coffeeStageTheme = useMemo(() => {
    if (isCitrus || coffee.syrup === "syrup_madu" || coffee.syrup === "syrup_duren") {
      return {
        bg: "#F9EFE5",
        border: "#EAD8C7",
        muted: "#5B4A42",
        accent: "#9A4E31",
        softGauge: "#EEDCC8",
      };
    }
    if (isSparkling) {
      return {
        bg: "#E6F2F2",
        border: "#D2E5E5",
        muted: "#425552",
        accent: "#356854",
        softGauge: "#D2E6E4",
      };
    }
    return {
      bg: "#EAF2EC",
      border: "#D9E6DD",
      muted: "#49574F",
      accent: "#356854",
      softGauge: "#D5E5DA",
    };
  }, [isCitrus, isSparkling, coffee.syrup]);

  function updateCoffee(
    patch: Partial<CoffeeRecipeConfig>,
    triggerPour = false,
    statusLabel?: string
  ) {
    setCoffeeConstraint(null);
    setCoffee((prev) => {
      const next: CoffeeRecipeConfig = { ...prev, ...patch };
      const nextHot =
        (coffeeByCode.get(next.vessel)?.visualMeta.temp as string) === "HOT";
      const nextBlack = Boolean(coffeeByCode.get(next.milk)?.visualMeta.isBlack);
      const msgs: string[] = [];

      if (nextHot) {
        if (next.ice !== "ice_none") next.ice = "ice_none";
        if (coffeeByCode.get(next.bean)?.visualMeta.icedOnly) {
          next.bean = "bean_house";
          msgs.push("Cold Brew khusus minuman dingin, dialihkan ke House Blend.");
        }
        if (coffeeByCode.get(next.milk)?.visualMeta.icedOnly) {
          next.milk = "milk_fresh";
          msgs.push("Jeruk dan soda khusus dingin, dialihkan ke Susu Segar.");
        }
        if (coffeeByCode.get(next.finishing)?.visualMeta.icedOnly) {
          next.finishing = "finish_none";
          msgs.push("Topping dingin dinonaktifkan untuk sajian panas.");
        }
      } else if (prev.ice === "ice_none" && patch.vessel) {
        next.ice = "ice_normal";
      }

      if (nextBlack && coffeeByCode.get(next.finishing)?.visualMeta.requiresMilk) {
        next.finishing = "finish_none";
        msgs.push("Microfoam hanya tersedia dengan pilihan susu.");
      }

      if (msgs.length > 0) setCoffeeConstraint(msgs.join(" "));
      return next;
    });
    if (statusLabel) setCoffeeStatusPill(statusLabel);
    if (triggerPour) setPourTrigger((n) => n + 1);
  }

  function setTempAndSize(temp: "ICED" | "HOT", size: "REG" | "LRG") {
    const code =
      temp === "HOT"
        ? size === "LRG"
          ? "vessel_hot_lrg"
          : "vessel_hot_reg"
        : size === "LRG"
          ? "vessel_iced_lrg"
          : "vessel_iced_reg";
    updateCoffee(
      { vessel: code },
      false,
      `${temp === "HOT" ? "Sajian Panas" : "Sajian Dingin"} · ${size === "LRG" ? "350 ml" : "250 ml"}`
    );
  }

  function applyCoffeePreset(preset: BuilderPresetDTO) {
    const cfg = preset.componentCodes as Partial<CoffeeRecipeConfig>;
    setCoffeeConstraint(null);
    setCoffee({
      ...DEFAULT_COFFEE,
      ...cfg,
      milkRatioPct:
        cfg.milkRatioPct ??
        (cfg.milkRatio === "LIGHT" ? 35 : cfg.milkRatio === "CREAMY" ? 80 : 60),
      sweetnessPct:
        cfg.sweetnessPct ??
        (cfg.sweetness === "sweet_0"
          ? 0
          : cfg.sweetness === "sweet_25"
            ? 25
            : cfg.sweetness === "sweet_50"
              ? 50
              : cfg.sweetness === "sweet_100"
                ? 100
                : 75),
      stirred: Boolean(cfg.stirred),
      customName: preset.name,
    });
    setCoffeeStatusPill(`${preset.name} dimuat`);
    setPourTrigger((n) => n + 1);
  }

  const coffeePrice = useMemo(() => {
    const keys = [
      coffee.vessel,
      coffee.bean,
      coffee.shot,
      coffee.milk,
      coffee.syrup,
      coffee.sweetness,
      coffee.ice,
      coffee.finishing,
    ];
    let total = 0;
    for (const k of keys) total += coffeeByCode.get(k)?.priceDelta || 0;
    return total;
  }, [coffee, coffeeByCode]);

  const coffeeTaste = useMemo(
    () => computeCoffeeTaste(coffee, coffeeByCode),
    [coffee, coffeeByCode]
  );

  const coffeeSummary = useMemo(() => {
    const lines = [
      coffeeByCode.get(coffee.vessel)?.name,
      `${coffeeByCode.get(coffee.bean)?.name || ""} · ${coffeeByCode.get(coffee.shot)?.name || ""}`,
      isBlack
        ? coffeeByCode.get(coffee.milk)?.name
        : `${coffeeByCode.get(coffee.milk)?.name || ""} (${coffee.milkRatioPct ?? 60}%)`,
      coffee.syrup !== "syrup_none"
        ? `${coffeeByCode.get(coffee.syrup)?.name || ""} (${coffee.sweetnessPct ?? 75}%)`
        : `Manis ${coffee.sweetnessPct ?? 75}%`,
      coffee.finishing !== "finish_none"
        ? coffeeByCode.get(coffee.finishing)?.name
        : null,
      coffee.stirred ? "Diaduk rata" : "Berlapis",
    ];
    return lines.filter(Boolean) as string[];
  }, [coffee, coffeeByCode, isBlack]);

  function handleAddCoffeeToCart() {
    const cleanName = coffee.customName?.trim() || undefined;
    addItem({
      clientId: `custom-coffee-${Date.now()}`,
      itemType: "CUSTOM_COFFEE",
      station: "BARISTA",
      title: cleanName
        ? `Racik Kopi: ${cleanName}`
        : `Racik ${coffeeByCode.get(coffee.bean)?.name || "Kopi TEGUK"}`,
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
  const bowlByCode = useMemo(() => {
    const map = new Map<string, BuilderComponentDTO>();
    for (const c of bowlComponents) map.set(c.code, c);
    return map;
  }, [bowlComponents]);

  const bowlByStep = (step: string) =>
    bowlComponents.filter((c) => c.stepKey === step);

  function applyBowlPreset(preset: BuilderPresetDTO) {
    const cfg = preset.componentCodes as Partial<BowlRecipeConfig>;
    setBowl({
      ...DEFAULT_BOWL,
      ...cfg,
      toppings: Array.isArray(cfg.toppings) ? cfg.toppings : [],
      portionSize: cfg.portionSize === "JUMBO" ? "JUMBO" : "REGULER",
      customName: preset.name,
    });
    setBowlStatusPill(`${preset.name} dimuat`);
  }

  function toggleBowlTopping(code: string, name: string) {
    setBowl((prev) => {
      const exists = prev.toppings.includes(code);
      setBowlStatusPill(exists ? `${name} dilepas` : `${name} ditambahkan`);
      return {
        ...prev,
        toppings: exists
          ? prev.toppings.filter((c) => c !== code)
          : [...prev.toppings, code],
      };
    });
  }

  const bowlPrice = useMemo(() => {
    const keys = [
      bowl.base,
      bowl.protein,
      bowl.veg || "veg_none",
      bowl.sauce,
      bowl.spice,
      bowl.egg,
      ...bowl.toppings,
    ];
    let total = bowl.portionSize === "JUMBO" ? 6000 : 0;
    for (const k of keys) total += bowlByCode.get(k)?.priceDelta || 0;
    return total;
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

  // Mini-circle active coffee stack chips (ala Gm Shamim "In your stack")
  const activeCoffeeStack = useMemo(() => {
    const list: Array<{
      code: string;
      label: string;
      hex: string;
      removable?: () => void;
    }> = [];
    const b = coffeeByCode.get(coffee.bean);
    if (b) list.push({ code: b.code, label: shortLabel(b.name), hex: b.visualHex });
    const m = coffeeByCode.get(coffee.milk);
    if (m) list.push({ code: m.code, label: shortLabel(m.name), hex: m.visualHex });
    const sy = coffeeByCode.get(coffee.syrup);
    if (sy && sy.code !== "syrup_none") {
      list.push({
        code: sy.code,
        label: shortLabel(sy.name),
        hex: sy.visualHex,
        removable: () =>
          updateCoffee({ syrup: "syrup_none" }, false, `${shortLabel(sy.name)} dilepas`),
      });
    }
    const fn = coffeeByCode.get(coffee.finishing);
    if (fn && fn.code !== "finish_none") {
      list.push({
        code: fn.code,
        label: shortLabel(fn.name),
        hex: fn.visualHex,
        removable: () =>
          updateCoffee(
            { finishing: "finish_none" },
            false,
            `${shortLabel(fn.name)} dilepas`
          ),
      });
    }
    return list;
  }, [coffee, coffeeByCode]);

  // Mini-circle active warung plate stack chips (ala Gm Shamim "In your stack")
  const activeBowlStack = useMemo(() => {
    const list: Array<{
      code: string;
      label: string;
      img: string;
      isGreen?: boolean;
      removable?: () => void;
    }> = [];
    const baseC = bowlByCode.get(bowl.base);
    if (baseC) {
      list.push({
        code: baseC.code,
        label: shortLabel(baseC.name),
        img: getCutoutPath(baseC, "/images/lauk/cutout-nasi-jeruk.png"),
      });
    }
    const protC = bowlByCode.get(bowl.protein);
    if (protC) {
      list.push({
        code: protC.code,
        label: shortLabel(protC.name),
        img: getCutoutPath(protC, "/images/lauk/cutout-ayam-suwir.png"),
      });
    }
    const vegC = bowlByCode.get(bowl.veg || "veg_none");
    if (vegC && vegC.code !== "veg_none") {
      list.push({
        code: vegC.code,
        label: shortLabel(vegC.name),
        img: getCutoutPath(vegC, "/images/lauk/cutout-orek-tempe.png"),
        removable: () => {
          setBowl((prev) => ({ ...prev, veg: "veg_none" }));
          setBowlStatusPill(`${shortLabel(vegC.name)} dilepas`);
        },
      });
    }
    const eggC = bowlByCode.get(bowl.egg);
    if (eggC && eggC.code !== "egg_none") {
      list.push({
        code: eggC.code,
        label: shortLabel(eggC.name),
        img: getCutoutPath(eggC, "/images/lauk/cutout-telur-mata-sapi.png"),
        removable: () => {
          setBowl((prev) => ({ ...prev, egg: "egg_none" }));
          setBowlStatusPill(`${shortLabel(eggC.name)} dilepas`);
        },
      });
    }
    const sauceC = bowlByCode.get(bowl.sauce);
    if (sauceC) {
      list.push({
        code: sauceC.code,
        label: shortLabel(sauceC.name),
        img: getCutoutPath(sauceC, "/images/lauk/cutout-sambal-merah.png"),
        isGreen: sauceC.code === "sauce_ijo",
      });
    }
    return list;
  }, [bowl, bowlByCode]);

  const activeBeanShort = shortLabel(coffeeByCode.get(coffee.bean)?.name || "House Blend");
  const activeMilkShort = shortLabel(coffeeByCode.get(coffee.milk)?.name || "Susu Segar");
  const activeSyrupShort = shortLabel(coffeeByCode.get(coffee.syrup)?.name || "Gula Aren");

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-5 sm:px-8 sm:pt-6">
      {toastMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#232A26] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}

      {/* Minimalist Top Bar + Unified Hub 3-Mode Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          {showEditorialIntro ? (
            <img
              src="/images/hero-glasshouse.jpg"
              alt="Rumah kaca TEGUK di Pajajaran Indah Bogor"
              width={72}
              height={72}
              fetchPriority="high"
              className="hidden h-14 w-16 shrink-0 rounded-[14px] border border-[#E3DED5] object-cover sm:block"
            />
          ) : null}
          <div>
            <h1 className="font-display text-[clamp(1.6rem,3vw,2.15rem)] font-medium leading-[1.08] text-[#232A26]">
              Racik kopi, piring, atau pilih menu.
            </h1>
            <p className="mt-1 text-sm text-[#525E57]">
              Putar gelas 3D atau susun lauk langsung dari meja Anda.
            </p>
          </div>
        </div>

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

      {/* Discreet Active Orders Strip */}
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

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-[28px] bg-[#EAF2EC] lg:col-span-5" />
          <div className="h-[520px] animate-pulse rounded-[28px] bg-[#F3EDE2] lg:col-span-7" />
        </div>
      ) : errorMsg ? (
        <div
          role="alert"
          className="mt-6 rounded-[20px] border border-[#A61E14]/30 bg-[#FAE8E6] p-6 text-sm text-[#A61E14]"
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
          MODE 1: RACIK KOPI (3D WebGL Bento Stage + Visual Swatch Grid)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "kopi" ? (
        <section
          aria-label="Racik Kopi"
          className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-7"
        >
          {/* Left 5 Cols: Playful Dynamic-Mood 3D WebGL Bento Stage */}
          <aside
            className="relative overflow-hidden rounded-[28px] border p-5 transition-colors duration-500 sm:p-6 lg:sticky lg:top-20 lg:col-span-5"
            style={{
              backgroundColor: coffeeStageTheme.bg,
              borderColor: coffeeStageTheme.border,
            }}
          >
            {/* Stage Header */}
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-medium text-[#232A26]">
                  {coffee.customName?.trim() || "Racikan Kopi Anda"}
                </h2>
                <p
                  className="mt-0.5 text-xs font-medium"
                  style={{ color: coffeeStageTheme.muted }}
                >
                  {isHot ? "Panas" : "Dingin"} · {isLargeCup ? "350 ml" : "250 ml"} ·{" "}
                  {shotIndex} Shot · ~{coffeeTaste.totalKcal} kkal
                </p>
              </div>
              <span className="font-mono-spec shrink-0 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-[#9A4E31] shadow-[0_2px_10px_rgba(35,42,38,0.06)]">
                {formatRupiah(coffeePrice)}
              </span>
            </div>

            {/* 3D WebGL Glass Viewport + Nixtio Floating Spec Pins */}
            <div className="relative my-2 flex items-center justify-center">
              {/* Nixtio-style floating spec pins on desktop/tablet */}
              <div className="pointer-events-none absolute left-0 top-5 z-10 flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/88 px-2.5 py-1 text-[11px] font-semibold text-[#232A26] shadow-sm backdrop-blur-sm">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: coffeeByCode.get(coffee.bean)?.visualHex || "#3C2014" }}
                    aria-hidden="true"
                  />
                  {shotIndex} Shot · {activeBeanShort}
                </span>
                {!isBlack ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/88 px-2.5 py-1 text-[11px] font-semibold text-[#232A26] shadow-sm backdrop-blur-sm">
                    <span
                      className="h-2 w-2 rounded-full border border-[#232A26]/20"
                      style={{ backgroundColor: coffeeByCode.get(coffee.milk)?.visualHex || "#FAF4E8" }}
                      aria-hidden="true"
                    />
                    {activeMilkShort} {coffee.milkRatioPct ?? 60}%
                  </span>
                ) : null}
              </div>

              {coffee.syrup !== "syrup_none" ? (
                <div className="pointer-events-none absolute bottom-10 right-0 z-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/88 px-2.5 py-1 text-[11px] font-semibold text-[#232A26] shadow-sm backdrop-blur-sm">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: coffeeByCode.get(coffee.syrup)?.visualHex || "#7C350D" }}
                      aria-hidden="true"
                    />
                    {activeSyrupShort} {coffee.sweetnessPct ?? 75}%
                  </span>
                </div>
              ) : null}

              <CoffeeGlass3D
                config={coffee}
                componentsByCode={coffeeByCode}
                pourTrigger={pourTrigger}
                stirTrigger={stirTrigger}
                onUserStir={(stirred) => {
                  setCoffee((prev) =>
                    prev.stirred === stirred ? prev : { ...prev, stirred }
                  );
                  if (stirred) setCoffeeStatusPill("Diaduk rata secara alami");
                }}
              />
            </div>

            {/* Gm Shamim Real-Time Status Confirmation Pill */}
            <div className="flex justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={coffeeStatusPill}
                  initial={{ opacity: 0, y: 5, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/92 px-3.5 py-1.5 text-xs font-semibold text-[#232A26] shadow-[0_4px_14px_rgba(35,42,38,0.08)]"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white">
                    <CheckMarkIcon className="h-2.5 w-2.5" />
                  </span>
                  <span>{coffeeStatusPill}</span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Gm Shamim Mini-Circle Ingredient Stack ("Isi gelasmu") */}
            <div className="mt-4 rounded-[18px] bg-white/72 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#525E57]">
                <span>Isi gelasmu ({activeCoffeeStack.length} lapis)</span>
                <span>{coffee.stirred ? "Diaduk Rata" : "Berlapis"}</span>
              </div>
              <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-0.5">
                {activeCoffeeStack.map((chip) => {
                  const inner = (
                    <>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E3DED5] bg-white shadow-xs">
                        <CoffeeIngredientGlyph
                          code={chip.code}
                          hex={chip.hex}
                          className="h-7 w-7"
                        />
                      </span>
                      <span className="max-w-[60px] truncate text-[10px] font-semibold text-[#232A26]">
                        {chip.label}
                      </span>
                    </>
                  );
                  return chip.removable ? (
                    <button
                      key={chip.code}
                      type="button"
                      onClick={chip.removable}
                      title={`Ketuk untuk melepas ${chip.label}`}
                      className="press-tactile flex shrink-0 flex-col items-center gap-1"
                    >
                      {inner}
                    </button>
                  ) : (
                    <div
                      key={chip.code}
                      className="flex shrink-0 flex-col items-center gap-1"
                    >
                      {inner}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3D Interactive Pour & Stir Actions */}
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPourTrigger((n) => n + 1);
                  setCoffeeStatusPill("Menuang espresso segar");
                }}
                className="press-tactile min-h-11 rounded-full border border-white/90 bg-white px-4 text-xs font-semibold text-[#232A26] shadow-xs hover:bg-[#FAF7F2]"
              >
                Tuang Espresso
              </button>
              <button
                type="button"
                onClick={() => {
                  setStirTrigger((n) => n + 1);
                  const nextStir = !coffee.stirred;
                  setCoffee((prev) => ({ ...prev, stirred: nextStir }));
                  setCoffeeStatusPill(
                    nextStir ? "Diaduk rata dengan sendok bar" : "Lapisan dipisahkan kembali"
                  );
                }}
                aria-pressed={Boolean(coffee.stirred)}
                className={`press-tactile min-h-11 rounded-full px-4 text-xs font-semibold ${
                  coffee.stirred
                    ? "bg-[#356854] text-white"
                    : "border border-white/90 bg-white text-[#232A26] shadow-xs hover:bg-[#FAF7F2]"
                }`}
              >
                {coffee.stirred ? "Pisahkan Lapisan" : "Aduk Gelas"}
              </button>
            </div>
          </aside>

          {/* Right 7 Cols: Photo Preset Dock + Visual Swatch Bento + Progressive Disclosure */}
          <div className="space-y-4 lg:col-span-7">
            {/* Photo Preset Dock (ala Victoria Grinevich & Gm Shamim House Stacks) */}
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {coffeePresets.map((preset) => {
                const thumb =
                  COFFEE_PRESET_PHOTOS[preset.name] ||
                  "/images/menu/es-kopi-aren.jpg";
                const active = coffee.customName === preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyCoffeePreset(preset)}
                    className={`press-tactile flex min-h-14 shrink-0 items-center gap-2.5 rounded-[18px] border p-2 pr-3.5 text-left ${
                      active
                        ? "border-[#356854] bg-[#EAF2EC]"
                        : "border-[#E3DED5] bg-white hover:bg-[#F3EDE2]"
                    }`}
                  >
                    <img
                      src={thumb}
                      alt={preset.name}
                      width={44}
                      height={44}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                    <span className="text-xs font-semibold text-[#232A26]">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {coffeeConstraint ? (
              <p
                role="status"
                className="rounded-[14px] bg-[#F7ECE6] px-4 py-2.5 text-xs font-medium text-[#5B4A42]"
              >
                {coffeeConstraint}
              </p>
            ) : null}

            {/* Consolidated Bento Swatch Card 1: Sajian, Biji & Susu */}
            <div className="space-y-4 rounded-[24px] border border-[#E3DED5] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  1. Gelas, Biji &amp; Susu
                </h3>
                <div className="flex flex-wrap gap-1.5">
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
                            active ? "bg-[#356854] text-white" : "text-[#525E57]"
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
                            active ? "bg-[#232A26] text-white" : "text-[#525E57]"
                          }`}
                        >
                          {sz === "REG" ? "Reguler" : "Besar"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4-Column Visual Swatch Grid: Biji Kopi */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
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
                      onClick={() =>
                        updateCoffee(
                          { bean: opt.code },
                          true,
                          `${shortLabel(opt.name)} dipilih`
                        )
                      }
                      className={`press-tactile relative flex flex-col items-center rounded-[18px] border p-3 text-center ${
                        active
                          ? "border-[#356854] bg-[#EAF2EC]"
                          : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                      } disabled:opacity-45`}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#356854] text-white"
                        >
                          <CheckMarkIcon className="h-3 w-3" />
                        </span>
                      ) : null}
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-2xs">
                        <CoffeeIngredientGlyph
                          code={opt.code}
                          hex={opt.visualHex}
                          className="h-7 w-7"
                        />
                      </span>
                      <span className="mt-2 line-clamp-1 text-xs font-semibold text-[#232A26]">
                        {shortLabel(opt.name)}
                      </span>
                      <span className="font-mono-spec mt-0.5 text-[11px] text-[#525E57]">
                        {opt.priceDelta > 0 ? `+${opt.priceDelta / 1000}rb` : "Termasuk"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 5-Tile Visual Swatch Grid: Susu / Mixer */}
              <div className="border-t border-[#F1EDE5] pt-3.5">
                <p className="mb-2.5 text-xs font-semibold text-[#525E57]">
                  Susu atau Mixer
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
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
                        onClick={() =>
                          updateCoffee(
                            { milk: opt.code },
                            true,
                            `${shortLabel(opt.name)} ditambahkan`
                          )
                        }
                        className={`press-tactile relative flex flex-col items-center rounded-[16px] border p-2.5 text-center ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC]"
                            : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                        } disabled:opacity-45`}
                      >
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white"
                          >
                            <CheckMarkIcon className="h-2.5 w-2.5" />
                          </span>
                        ) : null}
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-2xs">
                          <CoffeeIngredientGlyph
                            code={opt.code}
                            hex={opt.visualHex}
                            className="h-7 w-7"
                          />
                        </span>
                        <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                        <span className="font-mono-spec text-[10px] text-[#9A4E31]">
                          {opt.priceDelta > 0 ? `+${opt.priceDelta / 1000}rb` : "Gratis"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Consolidated Bento Swatch Card 2: Pemanis & Topping */}
            <div className="space-y-3.5 rounded-[24px] border border-[#E3DED5] bg-white p-4 sm:p-5">
              <h3 className="font-display text-base font-medium text-[#232A26]">
                2. Pemanis &amp; Topping
              </h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {coffeeByStep("syrup").map((opt) => {
                  const active = coffee.syrup === opt.code;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!opt.isAvailable}
                      onClick={() =>
                        updateCoffee(
                          { syrup: opt.code },
                          false,
                          opt.code === "syrup_none"
                            ? "Tanpa sirup pemanis"
                            : `${shortLabel(opt.name)} ditambahkan`
                        )
                      }
                      className={`press-tactile relative flex flex-col items-center rounded-[16px] border p-2.5 text-center ${
                        active
                          ? "border-[#9A4E31] bg-[#F7ECE6]"
                          : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                      } disabled:opacity-45`}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#9A4E31] text-white"
                        >
                          <CheckMarkIcon className="h-2.5 w-2.5" />
                        </span>
                      ) : null}
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-2xs">
                        <CoffeeIngredientGlyph
                          code={opt.code}
                          hex={opt.visualHex}
                          className="h-7 w-7"
                        />
                      </span>
                      <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                        {shortLabel(opt.name)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[#F1EDE5] pt-3 sm:grid-cols-4">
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
                      onClick={() =>
                        updateCoffee(
                          { finishing: opt.code },
                          false,
                          opt.code === "finish_none"
                            ? "Polos tanpa topping"
                            : `${shortLabel(opt.name)} ditambahkan`
                        )
                      }
                      className={`press-tactile relative flex items-center gap-2 rounded-[14px] border px-2.5 py-2 text-left ${
                        active
                          ? "border-[#356854] bg-[#EAF2EC]"
                          : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                      } disabled:opacity-45`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white">
                        <CoffeeIngredientGlyph
                          code={opt.code}
                          hex={opt.visualHex}
                          className="h-5 w-5"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                        <span className="font-mono-spec block text-[10px] text-[#9A4E31]">
                          {opt.priceDelta > 0 ? `+${opt.priceDelta / 1000}rb` : "Gratis"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Progressive Disclosure 1: Precision Takaran Sliders (ala Peno Lab sleek row) */}
            <details className="pastel-disclosure rounded-[20px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <span className="text-sm font-semibold text-[#232A26]">
                  Atur Takaran Presisi
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="font-mono-spec rounded-full bg-[#F3EDE2] px-3 py-1 text-xs font-medium text-[#525E57]">
                    {shotIndex} Shot · Manis {coffee.sweetnessPct ?? 75}%
                  </span>
                  <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
                </span>
              </summary>
              <div className="space-y-4 border-t border-[#F1EDE5] px-5 py-4">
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
                        true,
                        `Espresso ${val} Shot`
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
                        updateCoffee(
                          {
                            milkRatioPct: pct,
                            milkRatio: pctToMilkRatio(pct),
                          },
                          false,
                          `Rasio susu ${pct}%`
                        );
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
                      updateCoffee(
                        {
                          sweetnessPct: pct,
                          sweetness: pctToSweetCode(pct),
                        },
                        false,
                        `Level manis ${pct}%`
                      );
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
                          onClick={() =>
                            updateCoffee(
                              { ice: opt.code },
                              false,
                              `Es batu: ${opt.name}`
                            )
                          }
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

            {/* Progressive Disclosure 2: Nixtio Pastel Arc Gauge + Save Recipe */}
            <details className="pastel-disclosure rounded-[20px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <span className="text-sm font-semibold text-[#232A26]">
                  Profil Rasa, Kalori &amp; Simpan Resep
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="font-mono-spec rounded-full bg-[#EAF2EC] px-3 py-1 text-xs font-medium text-[#356854]">
                    ~{coffeeTaste.totalKcal} kkal
                  </span>
                  <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
                </span>
              </summary>
              <div className="space-y-4 border-t border-[#F1EDE5] px-5 py-4">
                <PastelArcGauge
                  kcal={coffeeTaste.totalKcal}
                  goalKcal={380}
                  subtitle={coffeeTaste.sensorySummary}
                  accentHex={coffeeStageTheme.accent}
                  softHex={coffeeStageTheme.softGauge}
                  metrics={[
                    { label: "Body", value: coffeeTaste.metrics.body, color: "#356854" },
                    { label: "Manis", value: coffeeTaste.metrics.sweetness, color: "#9A4E31" },
                    { label: "Pahit", value: coffeeTaste.metrics.bitterness, color: "#525E57" },
                    { label: "Kafein", value: coffeeTaste.metrics.caffeine, color: "#232A26" },
                  ]}
                />
                <div className="flex flex-col gap-2.5 border-t border-[#F1EDE5] pt-3 sm:flex-row sm:items-end">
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
                    className="press-tactile min-h-11 rounded-[12px] border border-[#DCE6DF] bg-[#EAF2EC] px-4 text-xs font-semibold text-[#232A26] hover:bg-[#DCEBE0]"
                  >
                    Simpan Resep
                  </button>
                </div>
              </div>
            </details>

            {/* Bento Espresso Capsule CTA Bar (ala Peno Lab & Gm Shamim) */}
            <div className="flex items-center justify-between gap-4 rounded-full bg-[#232A26] p-2 pl-6 text-white shadow-[0_12px_28px_rgba(35,42,38,0.14)]">
              <div>
                <p className="text-[11px] text-[#C5D1CA]">Total Racikan Kopi</p>
                <p className="font-mono-spec text-lg font-medium text-white">
                  {formatRupiah(coffeePrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCoffeeToCart}
                className="press-tactile min-h-12 rounded-full bg-[#356854] px-6 text-sm font-semibold text-white hover:bg-[#3F7A63]"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ====================================================================
          MODE 2: RACIK PIRING (Gm Shamim Playful Bento Tray + Cutout Swatches)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "piring" ? (
        <section
          aria-label="Racik Piring Warung"
          className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-7"
        >
          {/* Left 5 Cols: Playful Pastel Peach Bento Tray Stage */}
          <aside className="rounded-[28px] border border-[#EBDDD5] bg-[#F7ECE6] p-5 sm:p-6 lg:sticky lg:top-20 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-medium text-[#232A26]">
                  {bowl.customName?.trim() || "Piring Prasmanan Anda"}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#5B4A42]">
                  {bowl.portionSize === "JUMBO" ? "Porsi Jumbo" : "Porsi Reguler"} · ~
                  {bowlProfile.totalKcal} kkal
                </p>
              </div>
              <span className="font-mono-spec shrink-0 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-[#9A4E31] shadow-[0_2px_10px_rgba(91,74,66,0.08)]">
                {formatRupiah(bowlPrice)}
              </span>
            </div>

            <div className="my-4 flex justify-center">
              <BowlCanvas
                config={bowl}
                componentsByCode={bowlByCode}
                onClearSlot={(slot) => {
                  setBowl((prev) => ({
                    ...prev,
                    [slot]: slot === "veg" ? "veg_none" : "egg_none",
                  }));
                  setBowlStatusPill(
                    slot === "veg" ? "Sayur dilepas dari piring" : "Telur dilepas dari piring"
                  );
                }}
              />
            </div>

            {/* Gm Shamim Real-Time Status Pill */}
            <div className="flex justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={bowlStatusPill}
                  initial={{ opacity: 0, y: 5, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/92 px-3.5 py-1.5 text-xs font-semibold text-[#232A26] shadow-[0_4px_14px_rgba(91,74,66,0.08)]"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white">
                    <CheckMarkIcon className="h-2.5 w-2.5" />
                  </span>
                  <span>{bowlStatusPill}</span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Gm Shamim Mini-Circle Ingredient Stack ("Isi piringmu") */}
            <div className="mt-4 rounded-[18px] bg-white/74 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#5B4A42]">
                <span>Isi piringmu ({activeBowlStack.length} komponen)</span>
                <span>Ketuk sayur/telur untuk lepas</span>
              </div>
              <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-0.5">
                {activeBowlStack.map((chip) => {
                  const inner = (
                    <>
                      <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#E7D8CE] bg-white p-1 shadow-2xs">
                        <img
                          src={chip.img}
                          alt={chip.label}
                          width={36}
                          height={36}
                          className={`h-full w-full object-contain ${
                            chip.isGreen ? "hue-rotate-[88deg]" : ""
                          }`}
                        />
                      </span>
                      <span className="max-w-[60px] truncate text-[10px] font-semibold text-[#232A26]">
                        {chip.label}
                      </span>
                    </>
                  );
                  return chip.removable ? (
                    <button
                      key={chip.code}
                      type="button"
                      onClick={chip.removable}
                      title={`Ketuk untuk melepas ${chip.label}`}
                      className="press-tactile flex shrink-0 flex-col items-center gap-1"
                    >
                      {inner}
                    </button>
                  ) : (
                    <div
                      key={chip.code}
                      className="flex shrink-0 flex-col items-center gap-1"
                    >
                      {inner}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reguler / Jumbo Switch */}
            <div className="mt-3.5 grid grid-cols-2 rounded-full border border-[#E5D4CA] bg-white p-1">
              {(["REGULER", "JUMBO"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => {
                    setBowl((prev) => ({ ...prev, portionSize: sz }));
                    setBowlStatusPill(
                      sz === "JUMBO" ? "Porsi Jumbo diaktifkan" : "Porsi Reguler dipilih"
                    );
                  }}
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

          {/* Right 7 Cols: Photo Preset Dock + Visual Cutout Swatch Grid + Progressive Disclosure */}
          <div className="space-y-4 lg:col-span-7">
            {/* Photo Preset Dock */}
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {bowlPresets.map((preset) => {
                const thumb =
                  BOWL_PRESET_PHOTOS[preset.name] ||
                  "/images/menu/nasi-merem-melek.jpg";
                const active = bowl.customName === preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyBowlPreset(preset)}
                    className={`press-tactile flex min-h-14 shrink-0 items-center gap-2.5 rounded-[18px] border p-2 pr-3.5 text-left ${
                      active
                        ? "border-[#9A4E31] bg-[#F7ECE6]"
                        : "border-[#E3DED5] bg-white hover:bg-[#F3EDE2]"
                    }`}
                  >
                    <img
                      src={thumb}
                      alt={preset.name}
                      width={44}
                      height={44}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                    <span className="text-xs font-semibold text-[#232A26]">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Consolidated Bento Card 1: Nasi & Etalase Lauk Utama (4-Col Cutout Swatches!) */}
            <div className="space-y-4 rounded-[24px] border border-[#E3DED5] bg-white p-4 sm:p-5">
              <div>
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  1. Nasi &amp; Lauk Utama
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {bowlByStep("base").map((opt) => {
                    const active = bowl.base === opt.code;
                    const thumb =
                      (opt.visualMeta.imagePath as string) ||
                      "/images/lauk/cutout-nasi-jeruk.png";
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.isAvailable}
                        onClick={() => {
                          setBowl((prev) => ({ ...prev, base: opt.code }));
                          setBowlStatusPill(`${shortLabel(opt.name)} dipilih`);
                        }}
                        className={`press-tactile relative flex flex-col items-center rounded-[18px] border p-2.5 text-center ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6]"
                            : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                        } disabled:opacity-45`}
                      >
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#9A4E31] text-white"
                          >
                            <CheckMarkIcon className="h-3 w-3" />
                          </span>
                        ) : null}
                        <img
                          src={thumb}
                          alt={opt.name}
                          width={56}
                          height={56}
                          className="h-12 w-12 rounded-full object-cover shadow-2xs"
                        />
                        <span className="mt-1.5 line-clamp-1 text-xs font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                        <span className="font-mono-spec text-[11px] text-[#9A4E31]">
                          {formatRupiah(opt.priceDelta)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#F1EDE5] pt-3.5">
                <p className="mb-2.5 text-xs font-semibold text-[#525E57]">
                  Etalase Lauk Utama
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {bowlByStep("protein").map((opt) => {
                    const active = bowl.protein === opt.code;
                    const cutout = getCutoutPath(
                      opt,
                      "/images/lauk/cutout-ayam-suwir.png"
                    );
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.isAvailable}
                        onClick={() => {
                          setBowl((prev) => ({ ...prev, protein: opt.code }));
                          setBowlStatusPill(`${shortLabel(opt.name)} ditambahkan`);
                        }}
                        className={`press-tactile relative flex flex-col items-center rounded-[16px] border p-2.5 text-center ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6]"
                            : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                        } disabled:opacity-45`}
                      >
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#9A4E31] text-white"
                          >
                            <CheckMarkIcon className="h-2.5 w-2.5" />
                          </span>
                        ) : null}
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white p-1 shadow-2xs">
                          <img
                            src={cutout}
                            alt={opt.name}
                            width={48}
                            height={48}
                            className="h-full w-full object-contain"
                          />
                        </span>
                        <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                        <span className="font-mono-spec text-[10px] text-[#9A4E31]">
                          +{opt.priceDelta / 1000}rb
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Consolidated Bento Card 2: Sayur & Sambal */}
            <div className="space-y-4 rounded-[24px] border border-[#E3DED5] bg-white p-4 sm:p-5">
              <div>
                <h3 className="font-display text-base font-medium text-[#232A26]">
                  2. Sayur &amp; Sambal
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {bowlByStep("veg").map((opt) => {
                    const active = (bowl.veg || "veg_none") === opt.code;
                    const cutout =
                      opt.code === "veg_none"
                        ? null
                        : getCutoutPath(opt, "/images/lauk/cutout-orek-tempe.png");
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.isAvailable}
                        onClick={() => {
                          setBowl((prev) => ({ ...prev, veg: opt.code }));
                          setBowlStatusPill(
                            opt.code === "veg_none"
                              ? "Tanpa sayur pendamping"
                              : `${shortLabel(opt.name)} ditambahkan`
                          );
                        }}
                        className={`press-tactile relative flex flex-col items-center rounded-[16px] border p-2.5 text-center ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC]"
                            : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                        } disabled:opacity-45`}
                      >
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white"
                          >
                            <CheckMarkIcon className="h-2.5 w-2.5" />
                          </span>
                        ) : null}
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white p-1 shadow-2xs">
                          {cutout ? (
                            <img
                              src={cutout}
                              alt={opt.name}
                              width={44}
                              height={44}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <CoffeeIngredientGlyph code="syrup_none" className="h-6 w-6" />
                          )}
                        </span>
                        <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                        <span className="font-mono-spec text-[10px] text-[#356854]">
                          {opt.priceDelta > 0 ? `+${opt.priceDelta / 1000}rb` : "Polos"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-[#F1EDE5] pt-3.5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {bowlByStep("sauce").map((opt) => {
                    const active = bowl.sauce === opt.code;
                    const isGreen = opt.code === "sauce_ijo";
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.isAvailable}
                        onClick={() => {
                          setBowl((prev) => ({ ...prev, sauce: opt.code }));
                          setBowlStatusPill(`${shortLabel(opt.name)} ditambahkan`);
                        }}
                        className={`press-tactile relative flex items-center gap-2 rounded-[14px] border px-2.5 py-2 text-left ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6]"
                            : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                        }`}
                      >
                        <img
                          src="/images/lauk/cutout-sambal-merah.png"
                          alt={opt.name}
                          width={30}
                          height={30}
                          className={`h-7 w-7 shrink-0 object-contain ${
                            isGreen ? "hue-rotate-[88deg]" : ""
                          }`}
                        />
                        <span className="line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {bowlByStep("spice").map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setBowl((prev) => ({ ...prev, spice: opt.code }));
                        setBowlStatusPill(`Pedas: ${opt.name}`);
                      }}
                      className={`press-tactile min-h-10 rounded-full border px-2 text-xs font-semibold ${
                        bowl.spice === opt.code
                          ? "border-[#9A4E31] bg-[#9A4E31] text-white"
                          : "border-[#E3DED5] bg-[#FAF7F2] text-[#232A26]"
                      }`}
                    >
                      {opt.name.split(" - ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Progressive Disclosure 1: Telur, Perkedel & Kerupuk */}
            <details className="pastel-disclosure rounded-[20px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <span className="text-sm font-semibold text-[#232A26]">
                  Tambah Telur, Perkedel &amp; Kerupuk
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="font-mono-spec rounded-full bg-[#F7ECE6] px-3 py-1 text-xs font-medium text-[#5B4A42]">
                    {shortLabel(bowlByCode.get(bowl.egg)?.name || "Polos")}
                  </span>
                  <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
                </span>
              </summary>
              <div className="space-y-4 border-t border-[#F1EDE5] px-5 py-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {bowlByStep("egg").map((opt) => {
                    const active = bowl.egg === opt.code;
                    const cutout =
                      opt.code === "egg_none"
                        ? null
                        : getCutoutPath(opt, "/images/lauk/cutout-telur-mata-sapi.png");
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setBowl((prev) => ({ ...prev, egg: opt.code }));
                          setBowlStatusPill(
                            opt.code === "egg_none"
                              ? "Tanpa telur tambahan"
                              : `${shortLabel(opt.name)} ditambahkan`
                          );
                        }}
                        className={`press-tactile relative flex flex-col items-center rounded-[16px] border p-2.5 text-center ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6]"
                            : "border-[#E3DED5] bg-[#FAF7F2]"
                        }`}
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white p-1">
                          {cutout ? (
                            <img
                              src={cutout}
                              alt={opt.name}
                              width={40}
                              height={40}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <CoffeeIngredientGlyph code="syrup_none" className="h-6 w-6" />
                          )}
                        </span>
                        <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                          {shortLabel(opt.name)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#F1EDE5] pt-3">
                  {bowlByStep("topping").map((opt) => {
                    const active = bowl.toppings.includes(opt.code);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleBowlTopping(opt.code, opt.name)}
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

            {/* Progressive Disclosure 2: Nixtio Pastel Arc Gauge + Nama Piring */}
            <details className="pastel-disclosure rounded-[20px] border border-[#E3DED5] bg-white">
              <summary className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <span className="text-sm font-semibold text-[#232A26]">
                  Karakter Rasa, Kalori &amp; Nama Piring
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="font-mono-spec rounded-full bg-[#F7ECE6] px-3 py-1 text-xs font-medium text-[#9A4E31]">
                    ~{bowlProfile.totalKcal} kkal
                  </span>
                  <ChevronIcon className="disclosure-chevron h-4 w-4 text-[#525E57] transition-transform duration-200" />
                </span>
              </summary>
              <div className="space-y-4 border-t border-[#F1EDE5] px-5 py-4">
                <PastelArcGauge
                  kcal={bowlProfile.totalKcal}
                  goalKcal={950}
                  subtitle="Komposisi rasa gurih, pedas, dan rempah piring prasmanan Anda."
                  accentHex="#9A4E31"
                  softHex="#EFE0D7"
                  metrics={[
                    { label: "Gurih", value: bowlProfile.metrics.savory, color: "#9A4E31" },
                    { label: "Pedas", value: bowlProfile.metrics.spice, color: "#C64536" },
                    { label: "Rempah", value: bowlProfile.metrics.aroma, color: "#525E57" },
                    { label: "Segar", value: bowlProfile.metrics.freshness, color: "#356854" },
                  ]}
                />
                <div className="flex flex-col gap-2.5 border-t border-[#F1EDE5] pt-3 sm:flex-row sm:items-end">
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
                    className="press-tactile min-h-11 rounded-[12px] border border-[#E5D4CA] bg-[#F7ECE6] px-4 text-xs font-semibold text-[#232A26] hover:bg-[#F0DFD5]"
                  >
                    Simpan Resep
                  </button>
                </div>
              </div>
            </details>

            {/* Bento Espresso Capsule CTA Bar */}
            <div className="flex items-center justify-between gap-4 rounded-full bg-[#232A26] p-2 pl-6 text-white shadow-[0_12px_28px_rgba(35,42,38,0.14)]">
              <div>
                <p className="text-[11px] text-[#DFC8BC]">Total Piring Warung</p>
                <p className="font-mono-spec text-lg font-medium text-white">
                  {formatRupiah(bowlPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBowlToCart}
                className="press-tactile min-h-12 rounded-full bg-[#9A4E31] px-6 text-sm font-semibold text-white hover:bg-[#B25C3B]"
              >
                Masukkan Keranjang
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ====================================================================
          MODE 3: MENU SIAP SAJI (Nixtio Visual Category Chips + Airy Catalog)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "menu" ? (
        <section aria-label="Menu Siap Saji" className="mt-5 space-y-5">
          {savedRecipes.length > 0 ? (
            <div className="rounded-[20px] border border-[#E3DED5] bg-[#F3EDE2] p-4">
              <p className="text-xs font-semibold text-[#232A26]">
                Kartu Resep Tersimpan
              </p>
              <div className="mt-2.5 flex gap-3 overflow-x-auto pb-1">
                {savedRecipes.map((card) => (
                  <div
                    key={card.id}
                    className="flex min-w-56 flex-col justify-between rounded-[16px] border border-[#E3DED5] bg-white p-3.5"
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

          {/* Visual Photo Category Pills + Search */}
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
                className={`press-tactile inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-xs font-semibold ${
                  activeCategory === "all"
                    ? "bg-[#232A26] text-white"
                    : "border border-[#E3DED5] bg-white text-[#232A26] hover:bg-[#EAF2EC]"
                }`}
              >
                <img
                  src={CATEGORY_PHOTOS.all}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-full object-cover"
                />
                <span>Semua Menu ({items.length})</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.slug}
                  onClick={() => setActiveCategory(cat.slug)}
                  className={`press-tactile inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-xs font-semibold ${
                    activeCategory === cat.slug
                      ? "bg-[#232A26] text-white"
                      : "border border-[#E3DED5] bg-white text-[#232A26] hover:bg-[#EAF2EC]"
                  }`}
                >
                  <img
                    src={CATEGORY_PHOTOS[cat.slug] || CATEGORY_PHOTOS.all}
                    alt=""
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                  <span>{cat.name}</span>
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
                  className={`photo-zoom-frame flex items-center gap-4 rounded-[20px] border border-[#E3DED5] bg-white p-3.5 ${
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
                priority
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
