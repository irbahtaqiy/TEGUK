"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { computeCoffeeTaste } from "@/components/builders/CoffeeGlassCanvas";
import type { CameraPreset, PourKind } from "@/components/builders/CoffeeGlass3D";
import {
  BowlCanvas,
  computeBowlProfile,
  getCutoutPath,
} from "@/components/builders/BowlCanvas";
import { PastelArcGauge } from "@/components/builders/PastelArcGauge";
import { CoffeeIngredientGlyph } from "@/components/builders/IngredientVisualTile";
import { soundFx } from "@/lib/client/sound-fx";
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
import { PastelOSWindow } from "@/components/ui/PastelOSWindow";
import { DreamySkyBackdrop } from "@/components/world/DreamySkyBackdrop";
import { AnnieEntrancePortal } from "@/components/world/AnnieEntrancePortal";

const CoffeeGlass3D = dynamic(
  () =>
    import("@/components/builders/CoffeeGlass3D").then((m) => m.CoffeeGlass3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full max-w-[460px] items-center justify-center sm:h-[410px]">
        <div className="h-56 w-36 animate-pulse rounded-[30px] bg-white/65" />
      </div>
    ),
  }
);

export type HubMode = "kopi" | "piring" | "menu";
type CoffeeInspectorTab = "dasar" | "rasa" | "presisi";
type BowlInspectorTab = "utama" | "sambal" | "pelengkap";
type MenuMoodKey =
  | "all"
  | "signature"
  | "segar"
  | "creamy"
  | "kuat"
  | "pedas"
  | "cemilan";

interface FlyOrb {
  id: number;
  src: string;
  x: number;
  y: number;
}

const MENU_MOOD_CHIPS: Array<{ key: MenuMoodKey; label: string }> = [
  { key: "all", label: "Semua Rasa" },
  { key: "signature", label: "Andalan TEGUK" },
  { key: "segar", label: "Segar & Dingin" },
  { key: "creamy", label: "Creamy & Aren" },
  { key: "kuat", label: "Kopi Kuat" },
  { key: "pedas", label: "Pedas Nampol" },
  { key: "cemilan", label: "Teman Ngopi" },
];

function itemMatchesMood(item: CatalogMenuItem, mood: MenuMoodKey): boolean {
  if (mood === "all") return true;
  if (mood === "signature") return item.isSignature;
  if (mood === "cemilan") return item.categorySlug === "cemilan-teman-ngopi";
  const hay = `${item.name} ${item.description} ${item.categorySlug}`.toLowerCase();
  if (mood === "segar") {
    return /jeruk|yuzu|berry|tonic|cold|matcha|lemon|lychee|soda|segar/.test(hay);
  }
  if (mood === "creamy") {
    return /aren|susu|oat|almond|latte|creamy|pandan|cokelat|matcha/.test(hay);
  }
  if (mood === "kuat") {
    return /se-trong|setrong|americano|espresso|cold|toraja|hitam|double|bold/.test(hay);
  }
  if (mood === "pedas") {
    return /mercon|balado|merem|sambal|cumi|tongkol|pedas|geprek/.test(hay);
  }
  return true;
}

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

const EMPTY_COFFEE: CoffeeRecipeConfig = {
  vessel: "vessel_iced_reg",
  bean: "",
  shot: "shot_double",
  milk: "",
  milkRatio: "BALANCED",
  milkRatioPct: 60,
  syrup: "syrup_none",
  sweetness: "sweet_75",
  sweetnessPct: 75,
  ice: "ice_none",
  finishing: "finish_none",
  stirred: false,
  customName: "",
};

const EMPTY_BOWL: BowlRecipeConfig = {
  base: "",
  protein: "",
  veg: "veg_none",
  sauce: "",
  spice: "spice_1",
  egg: "egg_none",
  toppings: [],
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
    .replace("Tanpa Susu (Black)", "Hitam")
    .replace("Gula Aren Organik", "Gula Aren")
    .replace("Madu Hutan (Sayang)", "Madu Hutan")
    .replace("Puree Durian Medan", "Durian")
    .replace("Ekstrak Pandan Wangi", "Pandan")
    .replace("Polos Tanpa Topping", "Polos")
    .replace("Coffee Jelly Kenyal", "Coffee Jelly")
    .replace("Sea Salt Cold Foam", "Cold Foam")
    .replace("Steamed Microfoam", "Microfoam")
    .replace("House Blend Teguk", "House Blend")
    .replace("Arabika Gayo Honey", "Gayo Honey")
    .replace("Toraja Sapan Se-trong", "Toraja Bold")
    .replace("Cold Brew 16 Jam", "Cold Brew")
    .replace("Ayam Suwir Kemangi", "Ayam Suwir")
    .replace("Ayam Goreng Lengkuas", "Lengkuas")
    .replace("Tongkol Balado Merah", "Tongkol")
    .replace("Cumi Asin Pete Balado", "Cumi Pete")
    .replace("Oseng Daging Mercon", "Mercon")
    .replace("Nasi Goreng Merem Melek", "Nasi Merem")
    .replace("Mie Tek-Tek Nyemek", "Mie Nyemek")
    .replace("Nasi Daun Jeruk", "Nasi Jeruk")
    .replace("Nasi Putih Pulen", "Nasi Putih")
    .replace("Orek Tempe Basah", "Orek Tempe")
    .replace("Tumis Buncis & Kentang", "Tumis Buncis")
    .replace("Jukut Goreng Krispi", "Jukut Krispi")
    .replace("Tanpa Sayur Tambahan", "Tanpa Sayur")
    .replace("Sambal Bawang Korek", "Korek")
    .replace("Sambal Ijo Padang", "Sambal Ijo")
    .replace("Sambal Matah Kecombrang", "Matah")
    .replace("Bumbu Oseng Kecap", "Oseng Kecap")
    .replace("Telur Mata Sapi (1/2 Matang)", "Mata Sapi")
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

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        d="M3.5 8H6.8L11 4.5V15.5L6.8 12H3.5V8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {muted ? (
        <path
          d="M14 7.5L17.5 12.5M17.5 7.5L14 12.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M13.8 7.2C14.8 8 15.3 9 15.3 10C15.3 11 14.8 12 13.8 12.8M15.8 5.2C17.4 6.5 18.2 8.2 18.2 10C18.2 11.8 17.4 13.5 15.8 14.8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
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
  const {
    items: cartItems,
    addItem,
    updateQty,
    savedRecipes,
    saveRecipeCard,
    deleteRecipeCard,
  } = useTableCart();

  const [mode, setMode] = useState<HubMode>(initialMode);
  const [coffeeTab, setCoffeeTab] = useState<CoffeeInspectorTab>("dasar");
  const [bowlTab, setBowlTab] = useState<BowlInspectorTab>("utama");
  const [soundOn, setSoundOn] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [flyingOrbs, setFlyingOrbs] = useState<FlyOrb[]>([]);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [isDesktop, setIsDesktop] = useState(false);
  const [showPortal, setShowPortal] = useState(Boolean(showEditorialIntro));
  const [frontWindow, setFrontWindow] = useState<"left" | "right">("right");
  const [showLeftWindow, setShowLeftWindow] = useState(true);
  const [showRightWindow, setShowRightWindow] = useState(true);
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    reduceMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotionRef.current) return;
    if (typeof window !== "undefined" && window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setParallax({ x: nx * 24, y: ny * 16 });
  }

  // Catalog state
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [items, setItems] = useState<CatalogMenuItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrderDTO[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeMood, setActiveMood] = useState<MenuMoodKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<CatalogMenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<Record<string, string>>({});
  const [modalQty, setModalQty] = useState(1);
  const [pairingPick, setPairingPick] = useState<{
    drink: CatalogMenuItem;
    food: CatalogMenuItem;
  } | null>(null);

  // Coffee builder interactive 3D state (starts EMPTY so user fills freely!)
  const [coffeeComponents, setCoffeeComponents] = useState<BuilderComponentDTO[]>([]);
  const [coffeePresets, setCoffeePresets] = useState<BuilderPresetDTO[]>([]);
  const [coffee, setCoffee] = useState<CoffeeRecipeConfig>(EMPTY_COFFEE);
  const [pourTrigger, setPourTrigger] = useState(0);
  const [pourKind, setPourKind] = useState<PourKind>("espresso");
  const [isHoldingPour, setIsHoldingPour] = useState(false);
  const [stirTrigger, setStirTrigger] = useState(0);
  const [iceDropTrigger, setIceDropTrigger] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("hero");
  const [coffeeConstraint, setCoffeeConstraint] = useState<string | null>(null);
  const [coffeeStatusPill, setCoffeeStatusPill] = useState(
    "Gelas kosong · Pilih bahan di kanan untuk mulai menuang"
  );
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cascadeTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const [stageBurst, setStageBurst] = useState<{
    id: number;
    text: string;
    tone: "sage" | "peach";
  } | null>(null);

  function clearCascadeTimers() {
    for (const t of cascadeTimersRef.current) clearTimeout(t);
    cascadeTimersRef.current = [];
  }

  function scheduleCascade(fn: () => void, ms: number) {
    const id = setTimeout(fn, ms);
    cascadeTimersRef.current.push(id);
  }

  function triggerStageBurst(text: string, tone: "sage" | "peach") {
    const id = Date.now() + Math.floor(Math.random() * 100);
    setStageBurst({ id, text, tone });
    setTimeout(() => {
      setStageBurst((cur) => (cur?.id === id ? null : cur));
    }, 950);
  }

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
      clearCascadeTimers();
    };
  }, []);

  // Bowl builder interactive state (starts EMPTY so user plates freely!)
  const [bowlComponents, setBowlComponents] = useState<BuilderComponentDTO[]>([]);
  const [bowlPresets, setBowlPresets] = useState<BuilderPresetDTO[]>([]);
  const [bowl, setBowl] = useState<BowlRecipeConfig>(EMPTY_BOWL);
  const [bowlStatusPill, setBowlStatusPill] = useState(
    "Piring kosong · Ketuk atau tarik lauk di kanan"
  );
  const [dropPulseKey, setDropPulseKey] = useState(0);

  useEffect(() => {
    soundFx.setEnabled(soundOn);
  }, [soundOn]);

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
  const hasCoffeeAnyContent = Boolean(
    coffee.bean ||
      coffee.milk ||
      coffee.syrup !== "syrup_none" ||
      coffee.ice !== "ice_none" ||
      coffee.finishing !== "finish_none"
  );
  const maxCupMl = isLargeCup ? 350 : 250;
  const coffeeFillFraction = Math.min(
    1,
    (coffee.syrup !== "syrup_none" ? 0.16 : 0) +
      (coffee.milk ? (isBlack ? 0.5 : 0.52) : 0) +
      (coffee.bean ? 0.22 + shotIndex * 0.065 : 0)
  );
  const coffeeFillMl = Math.round(coffeeFillFraction * maxCupMl);

  // Dynamic pastel mood stage + subtle editorial watermark
  const coffeeStageTheme = useMemo(() => {
    if (!hasCoffeeAnyContent) {
      return {
        bg: "#EEF3EF",
        border: "#DCE5DE",
        muted: "#49574F",
        accent: "#356854",
        softGauge: "#D5E5DA",
        watermark: "TEGUK",
        watermarkColor: "rgba(53, 104, 84, 0.055)",
      };
    }
    if (isCitrus || coffee.syrup === "syrup_madu" || coffee.syrup === "syrup_duren") {
      return {
        bg: "#F9EFE5",
        border: "#EAD8C7",
        muted: "#5B4A42",
        accent: "#9A4E31",
        softGauge: "#EEDCC8",
        watermark: isCitrus ? "SOLAR CITRUS" : "MADU AREN",
        watermarkColor: "rgba(154, 78, 49, 0.065)",
      };
    }
    if (isSparkling) {
      return {
        bg: "#E6F2F2",
        border: "#D2E5E5",
        muted: "#425552",
        accent: "#356854",
        softGauge: "#D2E6E4",
        watermark: "TONIC BREW",
        watermarkColor: "rgba(53, 104, 84, 0.065)",
      };
    }
    return {
      bg: "#EAF2EC",
      border: "#D9E6DD",
      muted: "#49574F",
      accent: "#356854",
      softGauge: "#D5E5DA",
      watermark:
        coffee.customName?.trim().toUpperCase().slice(0, 14) ||
        (coffee.finishing === "finish_jelly" ? "SE-TRONG" : "KOPI AREN"),
      watermarkColor: "rgba(53, 104, 84, 0.065)",
    };
  }, [
    hasCoffeeAnyContent,
    isCitrus,
    isSparkling,
    coffee.syrup,
    coffee.customName,
    coffee.finishing,
  ]);

  function triggerPourFx(kind: PourKind) {
    setPourKind(kind);
    setPourTrigger((n) => n + 1);
    soundFx.playLiquidPour(0.38);
  }

  function triggerIceFx() {
    if (isHot) return;
    setIceDropTrigger((n) => n + 1);
    soundFx.playIceDrop();
  }

  function startHoldPour() {
    clearCascadeTimers();
    setIsHoldingPour(true);
    setPourKind("espresso");
    setPourTrigger((n) => n + 1);
    setCoffee((prev) =>
      prev.bean ? prev : { ...prev, bean: "bean_house", shot: "shot_double" }
    );
    setCoffeeStatusPill("Menuang espresso segar...");
    triggerStageBurst("+ Espresso", "sage");
    soundFx.playLiquidPour(0.65);

    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => {
      setCoffee((prev) => {
        if (!prev.bean) {
          return { ...prev, bean: "bean_house", shot: "shot_single" };
        }
        if (prev.shot === "shot_single") {
          setCoffeeStatusPill("Kekuatan naik ke 2 Shot");
          triggerStageBurst("2 Shot", "sage");
          return { ...prev, shot: "shot_double" };
        }
        if (prev.shot === "shot_double") {
          setCoffeeStatusPill("Maksimal 3 Shot Se-trong");
          triggerStageBurst("3 Shot Se-trong", "sage");
          return { ...prev, shot: "shot_triple" };
        }
        return prev;
      });
    }, 620);
  }

  function handleResetCoffee() {
    clearCascadeTimers();
    stopHoldPour();
    setCoffeeConstraint(null);
    setCoffee({ ...EMPTY_COFFEE, vessel: coffee.vessel });
    setCoffeeStatusPill("Gelas dikosongkan · Mulai racik lagi");
  }

  function stopHoldPour() {
    setIsHoldingPour(false);
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  function updateCoffee(
    patch: Partial<CoffeeRecipeConfig>,
    fx?: { pour?: PourKind; dropIce?: boolean },
    statusLabel?: string,
    burstText?: string
  ) {
    clearCascadeTimers();
    setCoffeeConstraint(null);
    setCoffee((prev) => {
      const next: CoffeeRecipeConfig = { ...prev, ...patch };
      const nextHot =
        (coffeeByCode.get(next.vessel)?.visualMeta.temp as string) === "HOT";
      const prevHot =
        (coffeeByCode.get(prev.vessel)?.visualMeta.temp as string) === "HOT";
      const nextBlack = Boolean(coffeeByCode.get(next.milk)?.visualMeta.isBlack);
      const hadContent = Boolean(
        prev.bean ||
          prev.milk ||
          prev.syrup !== "syrup_none" ||
          prev.ice !== "ice_none" ||
          prev.finishing !== "finish_none"
      );
      const msgs: string[] = [];

      if (nextHot) {
        if (next.ice !== "ice_none") next.ice = "ice_none";
        if (next.bean && coffeeByCode.get(next.bean)?.visualMeta.icedOnly) {
          next.bean = "bean_house";
          msgs.push("Cold Brew khusus minuman dingin, dialihkan ke House Blend.");
        }
        if (next.milk && coffeeByCode.get(next.milk)?.visualMeta.icedOnly) {
          next.milk = "milk_fresh";
          msgs.push("Jeruk dan soda khusus dingin, dialihkan ke Susu Segar.");
        }
        if (coffeeByCode.get(next.finishing)?.visualMeta.icedOnly) {
          next.finishing = "finish_none";
          msgs.push("Topping dingin dinonaktifkan untuk sajian panas.");
        }
      } else if (prevHot && hadContent && prev.ice === "ice_none" && patch.vessel) {
        // Only add ice when switching a FILLED hot drink back to iced (never on an empty glass!)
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
    if (burstText) triggerStageBurst(burstText, "sage");
    if (fx?.pour) triggerPourFx(fx.pour);
    if (fx?.dropIce) triggerIceFx();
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
    const willDropIce = temp === "ICED" && isHot && hasCoffeeAnyContent;
    updateCoffee(
      { vessel: code },
      { dropIce: willDropIce },
      `${temp === "HOT" ? "Cangkir Panas" : "Gelas Dingin"} · ${size === "LRG" ? "350 ml" : "250 ml"}`
    );
  }

  function applyCoffeePreset(preset: BuilderPresetDTO) {
    clearCascadeTimers();
    const cfg = preset.componentCodes as Partial<CoffeeRecipeConfig>;
    setCoffeeConstraint(null);
    const targetVessel = cfg.vessel || "vessel_iced_reg";
    const targetHot =
      (coffeeByCode.get(targetVessel)?.visualMeta.temp as string) === "HOT";

    // Choreographed live cascade from empty glass -> ice -> syrup -> milk -> espresso!
    setCoffee({
      ...EMPTY_COFFEE,
      vessel: targetVessel,
      ice: targetHot ? "ice_none" : cfg.ice || "ice_normal",
      customName: preset.name,
    });
    if (!targetHot) triggerIceFx();
    setCoffeeStatusPill(`Menyiapkan ${preset.name}...`);
    triggerStageBurst(preset.name, "sage");

    scheduleCascade(() => {
      setCoffee((prev) => ({
        ...prev,
        syrup: cfg.syrup || "syrup_none",
        sweetness: cfg.sweetness || "sweet_75",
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
      }));
      if (cfg.syrup && cfg.syrup !== "syrup_none") triggerPourFx("syrup");
    }, 180);

    scheduleCascade(() => {
      setCoffee((prev) => ({
        ...prev,
        milk: cfg.milk || "milk_fresh",
        milkRatio: cfg.milkRatio || "BALANCED",
        milkRatioPct:
          cfg.milkRatioPct ??
          (cfg.milkRatio === "LIGHT" ? 35 : cfg.milkRatio === "CREAMY" ? 80 : 60),
      }));
      const milkComp = cfg.milk ? coffeeByCode.get(cfg.milk) : undefined;
      triggerPourFx(milkComp?.visualMeta.isCitrus ? "citrus" : "milk");
    }, 420);

    scheduleCascade(() => {
      setCoffee((prev) => ({
        ...prev,
        bean: cfg.bean || "bean_house",
        shot: cfg.shot || "shot_double",
        finishing: cfg.finishing || "finish_none",
        stirred: Boolean(cfg.stirred),
      }));
      triggerPourFx("espresso");
      setCoffeeStatusPill(`${preset.name} siap dinikmati`);
    }, 680);
  }

  /** Playful choreographed Barista Surprise cascade */
  function handleRandomizeCoffee() {
    clearCascadeTimers();
    const beans = coffeeByStep("bean").filter((c) => c.isAvailable);
    const milks = coffeeByStep("milk").filter((c) => c.isAvailable);
    const syrups = coffeeByStep("syrup").filter((c) => c.isAvailable);
    const finishes = coffeeByStep("finishing").filter(
      (c) => c.isAvailable && !c.visualMeta.requiresMilk
    );
    if (beans.length === 0) return;

    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const chosenBean = pick(beans);
    const chosenMilk = pick(milks);
    const chosenSyrup = pick(syrups);
    const chosenFinish = pick(finishes);

    setCoffee({
      ...EMPTY_COFFEE,
      vessel: "vessel_iced_reg",
      ice: "ice_normal",
      customName: "Racikan Kejutan Barista",
    });
    setCoffeeStatusPill("Barista meracik kejutan...");
    triggerStageBurst("Kejutan Barista", "sage");
    triggerIceFx();

    scheduleCascade(() => {
      setCoffee((prev) => ({
        ...prev,
        syrup: chosenSyrup.code,
        milk: chosenMilk.code,
      }));
      triggerPourFx(chosenMilk.visualMeta.isCitrus ? "citrus" : "milk");
      setCoffeeStatusPill(`+ ${shortLabel(chosenMilk.name)} & ${shortLabel(chosenSyrup.name)}`);
    }, 240);

    scheduleCascade(() => {
      setCoffee((prev) => ({
        ...prev,
        bean: chosenBean.code,
        finishing: chosenFinish?.code || "finish_none",
      }));
      triggerPourFx("espresso");
      setCoffeeStatusPill(`Siap! ${shortLabel(chosenBean.name)} + ${shortLabel(chosenMilk.name)}`);
    }, 520);
  }

  const coffeePrice = useMemo(() => {
    if (!hasCoffeeAnyContent) return 0;
    const keys = [
      coffee.vessel,
      coffee.bean,
      coffee.bean ? coffee.shot : "",
      coffee.milk,
      coffee.syrup,
      coffee.sweetness,
      coffee.ice,
      coffee.finishing,
    ];
    let total = 0;
    for (const k of keys) {
      if (k) total += coffeeByCode.get(k)?.priceDelta || 0;
    }
    return total;
  }, [coffee, coffeeByCode, hasCoffeeAnyContent]);

  const coffeeTaste = useMemo(() => {
    if (!hasCoffeeAnyContent) {
      return {
        totalKcal: 0,
        metrics: { body: 0, acidity: 0, sweetness: 0, bitterness: 0, caffeine: 0 },
        sensorySummary: "Gelas masih kosong. Mulai tuang bahan di sebelah kanan.",
      };
    }
    return computeCoffeeTaste(
      {
        ...coffee,
        sweetness: coffee.syrup === "syrup_none" ? "sweet_0" : coffee.sweetness,
      },
      coffeeByCode
    );
  }, [coffee, coffeeByCode, hasCoffeeAnyContent]);

  const coffeeSummary = useMemo(() => {
    const lines = [
      coffeeByCode.get(coffee.vessel)?.name,
      coffee.bean
        ? `${coffeeByCode.get(coffee.bean)?.name || ""} · ${coffeeByCode.get(coffee.shot)?.name || ""}`
        : null,
      coffee.milk
        ? isBlack
          ? coffeeByCode.get(coffee.milk)?.name
          : `${coffeeByCode.get(coffee.milk)?.name || ""} (${coffee.milkRatioPct ?? 60}%)`
        : "Tanpa Susu (Black)",
      coffee.syrup !== "syrup_none"
        ? `${coffeeByCode.get(coffee.syrup)?.name || ""} (${coffee.sweetnessPct ?? 75}%)`
        : null,
      coffee.finishing !== "finish_none"
        ? coffeeByCode.get(coffee.finishing)?.name
        : null,
      coffee.stirred ? "Diaduk rata" : "Berlapis",
    ];
    return lines.filter(Boolean) as string[];
  }, [coffee, coffeeByCode, isBlack]);

  function handleAddCoffeeToCart() {
    if (!coffee.bean) {
      setCoffeeTab("dasar");
      setCoffeeStatusPill("Pilih Biji Kopi dulu untuk menyelesaikan");
      showToast("Pilih minimal 1 biji kopi dulu.");
      return;
    }
    const cleanName = coffee.customName?.trim() || undefined;
    const normalizedCoffee: CoffeeRecipeConfig = {
      ...coffee,
      milk: coffee.milk || "milk_none",
      customName: cleanName,
    };
    const visualThumb = isCitrus
      ? "/images/menu/kopi-jeruk-coldbrew.jpg"
      : normalizedCoffee.milk === "milk_oat"
        ? "/images/menu/kopi-oat-almond.jpg"
        : normalizedCoffee.finishing === "finish_jelly"
          ? "/images/menu/kopi-setrong-jelly.jpg"
          : "/images/menu/es-kopi-aren.jpg";
    addItem({
      clientId: `custom-coffee-${Date.now()}`,
      itemType: "CUSTOM_COFFEE",
      station: "BARISTA",
      title: cleanName
        ? `Racik Kopi: ${cleanName}`
        : `Racik ${coffeeByCode.get(normalizedCoffee.bean)?.name || "Kopi TEGUK"}`,
      customRecipeName: cleanName,
      unitPrice: coffeePrice,
      quantity: 1,
      summaryLines: coffeeSummary,
      coffeeConfig: normalizedCoffee,
      visualKey: visualThumb,
    });
    soundFx.playAddCart();
    showToast(`${cleanName || "Racikan Kopi"} masuk keranjang.`);
  }

  function handleSaveCoffeeCard() {
    if (!coffee.bean) {
      setCoffeeTab("dasar");
      showToast("Pilih minimal 1 biji kopi sebelum simpan resep.");
      return;
    }
    const cleanName = coffee.customName?.trim() || "Racikan Kopi TEGUK";
    saveRecipeCard({
      id: `coffee-${Date.now()}`,
      builderType: "COFFEE",
      name: cleanName,
      createdAt: new Date().toISOString(),
      estimatedPrice: coffeePrice,
      summary: coffeeSummary.join(" · "),
      coffeeConfig: {
        ...coffee,
        milk: coffee.milk || "milk_none",
        customName: cleanName,
      },
    });
    soundFx.playAddCart();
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

  function plateIngredient(stepKey: string, code: string, name: string) {
    clearCascadeTimers();
    let removed = false;
    if (stepKey === "base") removed = bowl.base === code;
    else if (stepKey === "protein") removed = bowl.protein === code;
    else if (stepKey === "veg") removed = bowl.veg === code && code !== "veg_none";
    else if (stepKey === "sauce") removed = bowl.sauce === code;
    else if (stepKey === "egg") removed = bowl.egg === code && code !== "egg_none";

    setBowl((prev) => {
      if (stepKey === "base") return { ...prev, base: removed ? "" : code };
      if (stepKey === "protein") return { ...prev, protein: removed ? "" : code };
      if (stepKey === "veg") return { ...prev, veg: removed ? "veg_none" : code };
      if (stepKey === "sauce") return { ...prev, sauce: removed ? "" : code };
      if (stepKey === "egg") return { ...prev, egg: removed ? "egg_none" : code };
      return prev;
    });
    setDropPulseKey((k) => k + 1);
    soundFx.playPlateDrop();
    const isRemoval = removed || code.endsWith("_none");
    setBowlStatusPill(
      isRemoval
        ? `${shortLabel(name)} dilepas dari piring`
        : `${shortLabel(name)} ditata ke piring`
    );
    if (!isRemoval) triggerStageBurst(`+ ${shortLabel(name)}`, "peach");
  }

  function handleResetBowl() {
    clearCascadeTimers();
    setBowl(EMPTY_BOWL);
    setDropPulseKey((k) => k + 1);
    setBowlStatusPill("Piring dikosongkan · Mulai tata lagi");
  }

  function applyBowlPreset(preset: BuilderPresetDTO) {
    clearCascadeTimers();
    const cfg = preset.componentCodes as Partial<BowlRecipeConfig>;
    setBowl({
      ...EMPTY_BOWL,
      portionSize: cfg.portionSize === "JUMBO" ? "JUMBO" : "REGULER",
      customName: preset.name,
    });
    setBowlStatusPill(`Menata ${preset.name}...`);
    triggerStageBurst(preset.name, "peach");

    scheduleCascade(() => {
      setBowl((prev) => ({ ...prev, base: cfg.base || "base_nasi_jeruk" }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
    }, 140);

    scheduleCascade(() => {
      setBowl((prev) => ({ ...prev, protein: cfg.protein || "prot_ayam_suwir" }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
    }, 320);

    scheduleCascade(() => {
      setBowl((prev) => ({
        ...prev,
        veg: cfg.veg || "veg_none",
        egg: cfg.egg || "egg_none",
      }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
    }, 500);

    scheduleCascade(() => {
      setBowl((prev) => ({
        ...prev,
        sauce: cfg.sauce || "sauce_korek",
        spice: cfg.spice || "spice_1",
        toppings: Array.isArray(cfg.toppings) ? cfg.toppings : [],
      }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
      setBowlStatusPill(`${preset.name} siap dinikmati`);
    }, 680);
  }

  /** Playful choreographed Chef Surprise cascade */
  function handleRandomizeBowl() {
    clearCascadeTimers();
    const bases = bowlByStep("base").filter((c) => c.isAvailable);
    const prots = bowlByStep("protein").filter((c) => c.isAvailable);
    const vegs = bowlByStep("veg").filter((c) => c.isAvailable && c.code !== "veg_none");
    const sauces = bowlByStep("sauce").filter((c) => c.isAvailable);
    const eggs = bowlByStep("egg").filter((c) => c.isAvailable && c.code !== "egg_none");
    if (prots.length === 0 || bases.length === 0) return;

    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const b = pick(bases);
    const p = pick(prots);
    const v = pick(vegs);
    const s = pick(sauces);
    const e = pick(eggs);

    setBowl({ ...EMPTY_BOWL, customName: "Piring Kejutan Chef" });
    setBowlStatusPill("Chef menata kejutan...");
    triggerStageBurst("Kejutan Chef", "peach");

    scheduleCascade(() => {
      setBowl((prev) => ({ ...prev, base: b.code }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
    }, 120);

    scheduleCascade(() => {
      setBowl((prev) => ({ ...prev, protein: p.code }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
    }, 280);

    scheduleCascade(() => {
      setBowl((prev) => ({ ...prev, veg: v.code, egg: e.code }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
    }, 440);

    scheduleCascade(() => {
      setBowl((prev) => ({ ...prev, sauce: s.code }));
      setDropPulseKey((k) => k + 1);
      soundFx.playPlateDrop();
      setBowlStatusPill(`Siap! ${shortLabel(p.name)} + ${shortLabel(s.name)}`);
    }, 600);
  }

  function toggleBowlTopping(code: string, name: string) {
    clearCascadeTimers();
    const exists = bowl.toppings.includes(code);
    setBowl((prev) => ({
      ...prev,
      toppings: exists
        ? prev.toppings.filter((c) => c !== code)
        : [...prev.toppings, code],
    }));
    setBowlStatusPill(exists ? `${name} dilepas` : `${name} ditambahkan`);
    if (!exists) triggerStageBurst(`+ ${name.split(" ")[0]}`, "peach");
    setDropPulseKey((k) => k + 1);
    soundFx.playPlateDrop();
  }

  const hasBowlAnyContent = Boolean(
    bowl.base ||
      bowl.protein ||
      (bowl.veg && bowl.veg !== "veg_none") ||
      bowl.sauce ||
      (bowl.egg && bowl.egg !== "egg_none") ||
      bowl.toppings.length > 0
  );

  const bowlPrice = useMemo(() => {
    if (!hasBowlAnyContent) return 0;
    const keys = [
      bowl.base,
      bowl.protein,
      bowl.veg || "veg_none",
      bowl.sauce,
      bowl.sauce ? bowl.spice : "",
      bowl.egg,
      ...bowl.toppings,
    ];
    let total = bowl.portionSize === "JUMBO" && bowl.base ? 6000 : 0;
    for (const k of keys) {
      if (k) total += bowlByCode.get(k)?.priceDelta || 0;
    }
    return total;
  }, [bowl, bowlByCode, hasBowlAnyContent]);

  const bowlProfile = useMemo(
    () => computeBowlProfile(bowl, bowlByCode),
    [bowl, bowlByCode]
  );

  const bowlSummary = useMemo(() => {
    const lines = [
      bowl.base
        ? `${bowlByCode.get(bowl.base)?.name || ""}${bowl.portionSize === "JUMBO" ? " (Jumbo)" : ""}`
        : null,
      bowl.protein ? bowlByCode.get(bowl.protein)?.name : null,
      bowl.veg && bowl.veg !== "veg_none" ? bowlByCode.get(bowl.veg)?.name : null,
      bowl.sauce ? bowlByCode.get(bowl.sauce)?.name : null,
      bowl.sauce ? bowlByCode.get(bowl.spice)?.name : null,
      bowl.egg !== "egg_none" ? bowlByCode.get(bowl.egg)?.name : null,
      ...bowl.toppings.map((c) => bowlByCode.get(c)?.name),
    ];
    return lines.filter(Boolean) as string[];
  }, [bowl, bowlByCode]);

  function handleAddBowlToCart() {
    if (!bowl.base || !bowl.protein) {
      setBowlTab("utama");
      setBowlStatusPill("Pilih Nasi/Mie dan Lauk Utama dulu");
      showToast("Pilih minimal 1 Nasi/Mie dan 1 Lauk Utama.");
      return;
    }
    const cleanName = bowl.customName?.trim() || undefined;
    const protComp = bowlByCode.get(bowl.protein);
    const visualThumb = protComp
      ? getCutoutPath(protComp, "/images/menu/nasi-merem-melek.jpg")
      : "/images/menu/nasi-merem-melek.jpg";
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
      visualKey: visualThumb,
    });
    soundFx.playAddCart();
    showToast(`${cleanName || "Piring Warung"} masuk keranjang.`);
  }

  function handleSaveBowlCard() {
    if (!bowl.base || !bowl.protein) {
      setBowlTab("utama");
      showToast("Pilih minimal 1 Nasi/Mie dan 1 Lauk Utama sebelum simpan resep.");
      return;
    }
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
    soundFx.playAddCart();
    showToast(`Resep "${cleanName}" tersimpan.`);
  }

  // Menu derivations
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const catMatch =
        activeCategory === "all" || item.categorySlug === activeCategory;
      const moodMatch = itemMatchesMood(item, activeMood);
      const q = searchQuery.trim().toLowerCase();
      const queryMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catMatch && moodMatch && queryMatch;
    });
  }, [items, activeCategory, activeMood, searchQuery]);

  // Contextual smart pairing suggestions based on cart composition
  const smartPairings = useMemo(() => {
    if (items.length === 0) return [];
    const hasBarista = cartItems.some((c) => c.station === "BARISTA");
    const hasKitchen = cartItems.some((c) => c.station === "KITCHEN");
    const inCartIds = new Set(
      cartItems.map((c) => c.menuItemId).filter(Boolean) as string[]
    );
    const pool = items.filter((it) => it.isAvailable && !inCartIds.has(it.id));

    if (hasBarista && !hasKitchen) {
      return pool
        .filter((it) => it.station === "KITCHEN")
        .sort((a, b) => Number(b.isSignature) - Number(a.isSignature))
        .slice(0, 3);
    }
    if (hasKitchen && !hasBarista) {
      return pool
        .filter((it) => it.station === "BARISTA")
        .sort((a, b) => Number(b.isSignature) - Number(a.isSignature))
        .slice(0, 3);
    }
    return [];
  }, [items, cartItems]);

  function launchFlyToCart(src: string, sourceEl?: HTMLElement | null) {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = sourceEl?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.45;
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setFlyingOrbs((prev) => [...prev.slice(-4), { id, src, x, y }]);
    setTimeout(() => {
      setFlyingOrbs((prev) => prev.filter((o) => o.id !== id));
    }, 560);
  }

  function handleQuickAddMenuItem(
    item: CatalogMenuItem,
    sourceEl?: HTMLElement | null
  ) {
    if (!item.isAvailable) return;
    const defaults: Record<string, string> = {};
    const summary: string[] = [];
    let delta = 0;
    for (const g of item.modifiers) {
      const opt = g.options[0];
      if (opt) {
        defaults[g.key] = opt.label;
        delta += opt.priceDelta;
        summary.push(`${g.label}: ${opt.label}`);
      }
    }
    addItem({
      clientId: `sig-${item.id}-${Date.now()}`,
      itemType: "SIGNATURE",
      station: item.station,
      menuItemId: item.id,
      title: item.name,
      unitPrice: item.basePrice + delta,
      quantity: 1,
      summaryLines: summary,
      selectedModifiers: defaults,
      visualKey: item.visualKey,
    });
    launchFlyToCart(item.visualKey, sourceEl);
    soundFx.playAddCart();
    showToast(`${item.name} masuk keranjang.`);
  }

  function getCartEntryForMenuItem(menuItemId: string) {
    const matches = cartItems.filter(
      (c) => c.itemType === "SIGNATURE" && c.menuItemId === menuItemId
    );
    if (matches.length === 0) return null;
    const totalQty = matches.reduce((sum, m) => sum + m.quantity, 0);
    return { totalQty, latestClientId: matches[matches.length - 1].clientId };
  }

  function handlePickRandomPairing() {
    const drinks = items.filter((i) => i.isAvailable && i.station === "BARISTA");
    const foods = items.filter((i) => i.isAvailable && i.station === "KITCHEN");
    if (drinks.length === 0 || foods.length === 0) return;
    const drink = drinks[Math.floor(Math.random() * drinks.length)];
    const food = foods[Math.floor(Math.random() * foods.length)];
    setPairingPick({ drink, food });
    soundFx.playPlateDrop();
  }

  function handleRemixMenuIn3D(item: CatalogMenuItem) {
    const hay = `${item.name} ${item.description} ${item.categorySlug}`.toLowerCase();
    const next: CoffeeRecipeConfig = {
      ...EMPTY_COFFEE,
      bean: "bean_house",
      milk: "milk_fresh",
      syrup: "syrup_aren",
      ice: "ice_normal",
      customName: `${item.name} (Racik)`,
    };
    if (/panas|hot/.test(hay)) {
      next.vessel = "vessel_hot_reg";
      next.ice = "ice_none";
    }
    if (/oat|almond|nabati/.test(hay)) next.milk = "milk_oat";
    else if (/jeruk|yuzu|citrus/.test(hay)) next.milk = "milk_orange";
    else if (/tonic|soda/.test(hay)) next.milk = "milk_tonic";
    else if (/americano|hitam|black/.test(hay)) next.milk = "milk_none";

    if (/cold brew|coldbrew/.test(hay)) next.bean = "bean_coldbrew";
    else if (/se-trong|setrong|toraja/.test(hay)) {
      next.bean = "bean_toraja";
      next.shot = "shot_triple";
    } else if (/gayo|honey/.test(hay)) next.bean = "bean_gayo";

    if (/durian|duren/.test(hay)) next.syrup = "syrup_duren";
    else if (/pandan/.test(hay)) next.syrup = "syrup_pandan";
    else if (/madu|sayang/.test(hay)) next.syrup = "syrup_madu";
    else if (/americano|hitam/.test(hay)) {
      next.syrup = "syrup_none";
      next.sweetness = "sweet_0";
      next.sweetnessPct = 0;
    }

    if (/jelly/.test(hay)) next.finishing = "finish_jelly";
    else if (/foam|sea salt/.test(hay)) next.finishing = "finish_foam";

    setCoffee(next);
    setCoffeeConstraint(null);
    setSelectedItem(null);
    setMode("kopi");
    setCoffeeStatusPill(`${item.name} siap dimodifikasi 3D`);
    triggerPourFx("espresso");
    if (next.ice !== "ice_none") {
      setTimeout(() => triggerIceFx(), 180);
    }
    showToast(`${item.name} dimuat ke Studio 3D.`);
  }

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
    soundFx.playAddCart();
    showToast(`${selectedItem.name} masuk keranjang.`);
    setSelectedItem(null);
  }

  function handleReorderSavedRecipe(card: SavedRecipeCard) {
    if (card.builderType === "COFFEE" && card.coffeeConfig?.bean) {
      addItem({
        clientId: `saved-coffee-${Date.now()}`,
        itemType: "CUSTOM_COFFEE",
        station: "BARISTA",
        title: `Racik Kopi: ${card.name}`,
        customRecipeName: card.name,
        unitPrice: card.estimatedPrice,
        quantity: 1,
        summaryLines: card.summary.split(" · "),
        coffeeConfig: {
          ...card.coffeeConfig,
          milk: card.coffeeConfig.milk || "milk_none",
        },
        visualKey: "/images/menu/es-kopi-aren.jpg",
      });
      soundFx.playAddCart();
      showToast(`"${card.name}" masuk keranjang.`);
    } else if (
      card.builderType === "BOWL" &&
      card.bowlConfig?.base &&
      card.bowlConfig?.protein
    ) {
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
        visualKey: "/images/menu/nasi-merem-melek.jpg",
      });
      soundFx.playAddCart();
      showToast(`"${card.name}" masuk keranjang.`);
    }
  }

  const activeCoffeeStack = useMemo(() => {
    const list: Array<{
      code: string;
      label: string;
      hex: string;
      removable?: () => void;
    }> = [];
    const b = coffee.bean ? coffeeByCode.get(coffee.bean) : undefined;
    if (b) {
      list.push({
        code: b.code,
        label: shortLabel(b.name),
        hex: b.visualHex,
        removable: () =>
          updateCoffee({ bean: "" }, undefined, `${shortLabel(b.name)} dikeluarkan`),
      });
    }
    const m = coffee.milk ? coffeeByCode.get(coffee.milk) : undefined;
    if (m) {
      list.push({
        code: m.code,
        label: shortLabel(m.name),
        hex: m.visualHex,
        removable: () =>
          updateCoffee({ milk: "" }, undefined, `${shortLabel(m.name)} dikeluarkan`),
      });
    }
    const sy = coffeeByCode.get(coffee.syrup);
    if (sy && sy.code !== "syrup_none") {
      list.push({
        code: sy.code,
        label: shortLabel(sy.name),
        hex: sy.visualHex,
        removable: () =>
          updateCoffee({ syrup: "syrup_none" }, undefined, `${shortLabel(sy.name)} dilepas`),
      });
    }
    const ic = coffeeByCode.get(coffee.ice);
    if (ic && ic.code !== "ice_none" && !isHot) {
      list.push({
        code: ic.code,
        label: ic.name,
        hex: "#DDEAF0",
        removable: () =>
          updateCoffee({ ice: "ice_none" }, undefined, "Es batu dikeluarkan"),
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
            undefined,
            `${shortLabel(fn.name)} dilepas`
          ),
      });
    }
    return list;
  }, [coffee, coffeeByCode, isHot]);

  const activeBowlStack = useMemo(() => {
    const list: Array<{
      code: string;
      label: string;
      img: string;
      isGreen?: boolean;
      removable?: () => void;
    }> = [];
    const baseC = bowl.base ? bowlByCode.get(bowl.base) : undefined;
    if (baseC) {
      list.push({
        code: baseC.code,
        label: shortLabel(baseC.name),
        img: getCutoutPath(baseC, "/images/lauk/cutout-nasi-jeruk.png"),
        removable: () => {
          setBowl((prev) => ({ ...prev, base: "" }));
          setBowlStatusPill(`${shortLabel(baseC.name)} dilepas`);
        },
      });
    }
    const protC = bowl.protein ? bowlByCode.get(bowl.protein) : undefined;
    if (protC) {
      list.push({
        code: protC.code,
        label: shortLabel(protC.name),
        img: getCutoutPath(protC, "/images/lauk/cutout-ayam-suwir.png"),
        removable: () => {
          setBowl((prev) => ({ ...prev, protein: "" }));
          setBowlStatusPill(`${shortLabel(protC.name)} dilepas`);
        },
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
    const sauceC = bowl.sauce ? bowlByCode.get(bowl.sauce) : undefined;
    if (sauceC) {
      list.push({
        code: sauceC.code,
        label: shortLabel(sauceC.name),
        img: getCutoutPath(sauceC, "/images/lauk/cutout-sambal-merah.png"),
        isGreen: sauceC.code === "sauce_ijo",
        removable: () => {
          setBowl((prev) => ({ ...prev, sauce: "" }));
          setBowlStatusPill(`${shortLabel(sauceC.name)} dilepas`);
        },
      });
    }
    for (const topCode of bowl.toppings) {
      const topC = bowlByCode.get(topCode);
      if (topC) {
        list.push({
          code: topC.code,
          label: topC.name.split(" ")[0],
          img: "/images/menu/cemilan-cireng-pisang.jpg",
          removable: () => toggleBowlTopping(topC.code, topC.name),
        });
      }
    }
    return list;
  }, [bowl, bowlByCode]);

  const activeProtShort = shortLabel(bowlByCode.get(bowl.protein)?.name || "WARUNG TEGUK");

  function attachBowlDrag(
    e: React.DragEvent,
    stepKey: string,
    code: string,
    name: string
  ) {
    e.dataTransfer.setData(
      "application/x-teguk-bowl",
      JSON.stringify({ stepKey, code, name })
    );
    e.dataTransfer.effectAllowed = "copy";
  }

  return (
    <div
      onPointerMove={handleCanvasPointerMove}
      className="relative mx-auto max-w-[1380px] px-3 pt-2.5 sm:px-6 lg:px-6 lg:pt-3.5"
    >
      {/* Real-Time Animated Dreamy Pastel Clouds + Sunlit Wooden Cafe Counter (Desktop Only) */}
      {isDesktop ? (
        <DreamySkyBackdrop
          mood={mode}
          parallaxX={parallax.x}
          parallaxY={parallax.y}
          showCounter={mode !== "menu"}
        />
      ) : null}

      {/* Full-Screen WebByAnnie-Inspired Interactive Cloud Entrance Portal (Desktop Only) */}
      <AnimatePresence>
        {isDesktop && showPortal ? (
          <AnnieEntrancePortal
            tableName={tableCode === "M-01" ? "Meja 01" : tableCode}
            onEnter={(targetMode) => {
              if (targetMode) setMode(targetMode);
              setShowLeftWindow(true);
              setShowRightWindow(true);
              setShowPortal(false);
            }}
          />
        ) : null}
      </AnimatePresence>

      {/* Parabolic Fly-to-Cart Micro-Interaction */}
      <AnimatePresence>
        {flyingOrbs.map((orb) => (
          <motion.div
            key={orb.id}
            initial={{
              x: orb.x - 22,
              y: orb.y - 22,
              scale: 1,
              opacity: 0.96,
            }}
            animate={{
              x:
                typeof window !== "undefined"
                  ? window.innerWidth / 2 - 14
                  : orb.x,
              y:
                typeof window !== "undefined"
                  ? window.innerHeight - 40
                  : orb.y + 240,
              scale: 0.32,
              opacity: 0.15,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-50 h-11 w-11 overflow-hidden rounded-full border-2 border-white shadow-lg"
          >
            <img
              src={orb.src}
              alt=""
              width={44}
              height={44}
              className="h-full w-full object-cover"
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {toastMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-20 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#232A26] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}

      {/* Editorial World Headline + Retro-Pastel Y2K Mode Switcher */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className={mode === "menu" ? "block" : "hidden md:block"}>
          <h1 className="font-display text-[clamp(1.45rem,2.3vw,2.15rem)] font-semibold leading-[1.06] text-[#232A26]">
            {showEditorialIntro ? (
              <>
                Mulai dari{" "}
                <span className="font-editorial text-[1.18em] italic text-[#232A26] underline decoration-[#FBE8A6] decoration-[5px] underline-offset-4">
                  gelas &amp; piring kosong.
                </span>
              </>
            ) : (
              <>
                Racik kopi,{" "}
                <span className="font-editorial text-[1.18em] italic text-[#232A26] underline decoration-[#F9CBB8] decoration-[5px] underline-offset-4">
                  tata piring,
                </span>{" "}
                atau pilih menu.
              </>
            )}
          </h1>
          <p className="mt-1 inline-block rounded-full bg-[#FFFCF5]/80 px-3 py-0.5 text-xs font-medium text-[#232A26] backdrop-blur-xs lg:border lg:border-[#232A26]/20">
            Geser atau lipat jendela OS di layar, tuang lapisan 3D, atau pesan dari 28 menu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Mode pemesanan TEGUK"
            className="inline-grid flex-1 grid-cols-3 rounded-full border-2 border-[#232A26] bg-[#FFFCF5]/95 p-1 shadow-[3px_3px_0_#232A26] sm:flex-none"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "kopi"}
              onClick={() => {
                setMode("kopi");
                setShowLeftWindow(true);
                setShowRightWindow(true);
              }}
              className={`press-tactile inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-bold sm:px-4 sm:text-sm ${
                mode === "kopi"
                  ? "bg-[#356854] text-white"
                  : "text-[#232A26] hover:bg-[#EAF2EC]"
              }`}
            >
              <CoffeeCupIcon className="h-4 w-4 shrink-0" />
              <span className="sm:hidden">Kopi</span>
              <span className="hidden sm:inline">Racik Kopi</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "piring"}
              onClick={() => {
                setMode("piring");
                setShowLeftWindow(true);
                setShowRightWindow(true);
              }}
              className={`press-tactile inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-bold sm:px-4 sm:text-sm ${
                mode === "piring"
                  ? "bg-[#9A4E31] text-white"
                  : "text-[#232A26] hover:bg-[#F7ECE6]"
              }`}
            >
              <BowlIcon className="h-4 w-4 shrink-0" />
              <span className="sm:hidden">Piring</span>
              <span className="hidden sm:inline">Racik Piring</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "menu"}
              onClick={() => setMode("menu")}
              className={`press-tactile inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-bold sm:px-4 sm:text-sm ${
                mode === "menu"
                  ? "bg-[#232A26] text-white"
                  : "text-[#232A26] hover:bg-[#FBE8A6]"
              }`}
            >
              <span>Menu ({items.length || 28})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Matikan efek suara interaksi" : "Aktifkan efek suara interaksi"}
            title={soundOn ? "Efek suara aktif" : "Efek suara senyap"}
            className={`btn-y2k-pill hidden h-11 w-11 shrink-0 items-center justify-center rounded-full sm:inline-flex ${
              soundOn ? "text-[#356854]" : "text-[#525E57]"
            }`}
          >
            <SoundIcon muted={!soundOn} />
          </button>
        </div>
      </div>

      {/* Discreet Active Orders Strip */}
      {recentOrders.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-full border border-white/85 bg-white/78 px-4 py-2 text-xs shadow-2xs backdrop-blur-md">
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
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-[28px] bg-white/60 lg:col-span-3" />
          <div className="h-[520px] animate-pulse rounded-full bg-white/45 lg:col-span-5" />
          <div className="h-[520px] animate-pulse rounded-[28px] bg-white/60 lg:col-span-4" />
        </div>
      ) : errorMsg ? (
        <div
          role="alert"
          className="mt-5 rounded-[20px] border border-[#A61E14]/30 bg-[#FAE8E6] p-6 text-sm text-[#A61E14]"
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
          MODE 1: RACIK KOPI - 3-Zone Interactive Desktop World (Left OS Window + Unboxed 3D Hero + Right OS Window)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "kopi" ? (
        <section
          aria-label="Racik Kopi"
          className="mt-2.5 grid grid-cols-1 items-start gap-3.5 md:mt-4 md:grid-cols-12 md:gap-5 lg:mt-4 lg:items-center lg:gap-5"
        >
          {/* ZONE 1 (Desktop Left Floating Retro-Pastel OS Window): MEJA BARISTA */}
          <div className={`order-3 min-w-0 md:col-span-12 lg:order-1 lg:col-span-3 ${showLeftWindow ? "" : "lg:invisible lg:pointer-events-none"}`}>
            <PastelOSWindow
              title="MEJA BARISTA.APP"
              badge={isHot ? "PANAS" : "DINGIN"}
              tone="butter"
              zIndex={frontWindow === "left" ? 24 : 14}
              onFocus={() => setFrontWindow("left")}
              onClose={() => setShowLeftWindow(false)}
              bodyClassName="space-y-3.5 p-3.5"
            >
              {/* Photo Preset Quick Recipes */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#525E57]">
                  Resep Cepat Barista
                </p>
                <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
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
                        className={`press-tactile flex min-h-11 items-center gap-2.5 rounded-[16px] border p-1.5 pr-3 text-left ${
                          active
                            ? "border-[#356854] bg-[#EAF2EC] shadow-2xs"
                            : "border-white/90 bg-white/80 hover:bg-white"
                        }`}
                      >
                        <img
                          src={thumb}
                          alt={preset.name}
                          width={34}
                          height={34}
                          className="h-8 w-8 shrink-0 rounded-full object-cover shadow-2xs"
                        />
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#232A26]">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Removable Layer Stack inside Gelas */}
              <div className="border-t border-[#E6EAE4] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525E57]">
                    Isi Gelas ({activeCoffeeStack.length})
                  </p>
                  {hasCoffeeAnyContent ? (
                    <span className="font-mono-spec text-[10px] font-medium text-[#356854]">
                      {coffee.stirred ? "Diaduk" : "Berlapis"}
                    </span>
                  ) : null}
                </div>
                {activeCoffeeStack.length === 0 ? (
                  <p className="mt-1.5 rounded-[14px] bg-[#FAF7F2]/90 px-3 py-2 text-[11px] text-[#525E57]">
                    Gelas kosong. Pilih bahan di jendela Lemari Bahan kanan.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeCoffeeStack.map((chip) => (
                      <button
                        key={chip.code}
                        type="button"
                        onClick={chip.removable}
                        title={`Ketuk untuk mengeluarkan ${chip.label}`}
                        className="press-tactile inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#DCE6DF] bg-white py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-[#232A26] hover:border-[#A6281F]/40"
                      >
                        <CoffeeIngredientGlyph
                          code={chip.code}
                          hex={chip.hex}
                          className="h-4 w-4"
                        />
                        <span>{chip.label}</span>
                        <span className="text-[10px] text-[#525E57]" aria-hidden="true">
                          ×
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Progressive Disclosure: Profil Rasa & Simpan Resep */}
              <details className="pastel-disclosure rounded-[18px] border border-white/90 bg-white/80">
                <summary className="flex min-h-11 items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-[#232A26]">
                    Profil Rasa &amp; Simpan
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="font-mono-spec rounded-full bg-[#EAF2EC] px-2 py-0.5 text-[11px] font-medium text-[#356854]">
                      ~{coffeeTaste.totalKcal} kkal
                    </span>
                    <ChevronIcon className="disclosure-chevron h-3.5 w-3.5 text-[#525E57] transition-transform duration-200" />
                  </span>
                </summary>
                <div className="space-y-3 border-t border-[#ECE9E1] px-3.5 py-3">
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
                  <div className="space-y-2 border-t border-[#ECE9E1] pt-2.5">
                    <label
                      htmlFor="coffee-recipe-name"
                      className="block text-[11px] font-semibold text-[#232A26]"
                    >
                      Nama racikan (opsional)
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
                      className="min-h-10 w-full rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] px-3 text-xs text-[#232A26]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCoffeeCard}
                      className="btn-glossy-pearl press-tactile min-h-10 w-full rounded-full text-xs font-semibold text-[#232A26]"
                    >
                      Simpan Resep
                    </button>
                  </div>
                </div>
              </details>
            </PastelOSWindow>
          </div>

          {/* ZONE 2 (Center UNBOXED Floating 3D Hero Stage on Desktop; Sticky Compact on Phone) */}
          <div className="sticky top-[61px] z-20 order-1 -mx-3 bg-[#FAF6EF]/96 px-3 pb-2 pt-1 backdrop-blur-md md:top-20 md:col-span-6 md:m-0 md:bg-transparent md:p-0 md:backdrop-blur-none lg:static lg:order-2 lg:col-span-5">
            <aside className="relative min-w-0 overflow-hidden rounded-[24px] p-3 shadow-[0_12px_28px_rgba(35,42,38,0.09)] md:rounded-[30px] md:p-5 md:shadow-none lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0">
              {/* Mobile/Tablet rounded pastel stage card (hidden on Desktop open sky!) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[24px] border transition-colors duration-500 md:rounded-[30px] lg:hidden"
                style={{
                  backgroundColor: coffeeStageTheme.bg,
                  borderColor: coffeeStageTheme.border,
                }}
              />
              {/* Desktop open-sky sunlit halo behind 3D Glass */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-8 -inset-y-6 hidden rounded-full blur-3xl lg:block"
                style={{
                  background:
                    "radial-gradient(circle at 50% 48%, rgba(255,253,248,0.92) 0%, rgba(234,242,236,0.45) 48%, rgba(255,253,248,0) 74%)",
                }}
              />

              {/* Giant Dreamy Parallax Italic Editorial Typography Behind 3D Glass */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 select-none overflow-hidden text-center font-editorial text-[clamp(2.8rem,6.6vw,6.1rem)] italic leading-none tracking-[-0.03em] transition-transform duration-300"
                style={{
                  color: "rgba(53, 104, 84, 0.11)",
                  transform: `translate3d(${parallax.x * -0.65}px, calc(-50% + ${parallax.y * -0.45}px), 0)`,
                }}
              >
                {hasCoffeeAnyContent ? coffeeStageTheme.watermark.toLowerCase() : "racik kopimu"}
              </div>

              {/* Floating Top Meta & Camera Bar */}
              <div className="relative z-10 flex items-center justify-between gap-2 md:flex-wrap lg:justify-center lg:gap-2.5">
                <div className="min-w-0 lg:hidden">
                  <h2 className="truncate font-display text-base font-medium text-[#232A26] md:text-xl">
                    {coffee.customName?.trim() ||
                      (hasCoffeeAnyContent ? "Racikan Kopi" : "Gelas Siap Diracik")}
                  </h2>
                  <p
                    className="truncate text-[11px] font-medium"
                    style={{ color: coffeeStageTheme.muted }}
                  >
                    {isHot ? "Panas" : "Dingin"} ·{" "}
                    <span className="font-mono-spec">
                      {coffeeFillMl} / {maxCupMl} ml
                    </span>
                  </p>
                </div>

                {/* Desktop Floating Volume Pill */}
                <span className="hidden items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#232A26] shadow-xs backdrop-blur-md lg:inline-flex">
                  <span className="h-2 w-2 rounded-full bg-[#356854]" />
                  <span>{isHot ? "Panas" : "Dingin"}</span>
                  <span className="text-[#9AA6A0]">·</span>
                  <span className="font-mono-spec text-[#356854]">
                    {coffeeFillMl} / {maxCupMl} ml
                  </span>
                </span>

                <div className="flex shrink-0 items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="Sudut kamera 3D"
                    className="hidden rounded-full border border-white/90 bg-white/80 p-0.5 shadow-xs backdrop-blur-md md:inline-flex"
                  >
                    {(
                      [
                        { key: "hero", label: "Samping" },
                        { key: "top", label: "Atas" },
                        { key: "macro", label: "Lapisan" },
                      ] as const
                    ).map((cam) => (
                      <button
                        key={cam.key}
                        type="button"
                        onClick={() => setCameraPreset(cam.key)}
                        className={`press-tactile min-h-8 rounded-full px-3 text-[11px] font-semibold ${
                          cameraPreset === cam.key
                            ? "btn-glossy-sage text-white"
                            : "text-[#525E57] hover:text-[#232A26]"
                        }`}
                      >
                        {cam.label}
                      </button>
                    ))}
                  </div>

                  {hasCoffeeAnyContent ? (
                    <button
                      type="button"
                      onClick={handleResetCoffee}
                      className="btn-glossy-pearl press-tactile min-h-9 rounded-full px-3 text-[11px] font-semibold text-[#525E57] hover:text-[#232A26]"
                    >
                      Kosongkan
                    </button>
                  ) : null}

                  <span className="font-mono-spec rounded-full bg-white px-3 py-1 text-xs font-medium text-[#9A4E31] shadow-xs lg:hidden">
                    {formatRupiah(coffeePrice)}
                  </span>
                </div>
              </div>

              {/* Giant Floating Unboxed 3D WebGL Glass + Burst Micro-Badge */}
              <div className="relative z-10 flex items-center justify-center lg:my-0">
                <AnimatePresence>
                  {stageBurst && stageBurst.tone === "sage" ? (
                    <motion.span
                      key={stageBurst.id}
                      initial={{ opacity: 0, y: 12, scale: 0.85 }}
                      animate={{ opacity: 1, y: -14, scale: 1 }}
                      exit={{ opacity: 0, y: -28, scale: 0.92 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      aria-hidden="true"
                      className="btn-glossy-sage pointer-events-none absolute top-3 z-20 rounded-full px-3.5 py-1 text-[11px] font-semibold text-white"
                    >
                      {stageBurst.text}
                    </motion.span>
                  ) : null}
                </AnimatePresence>

                <CoffeeGlass3D
                  config={coffee}
                  componentsByCode={coffeeByCode}
                  pourTrigger={pourTrigger}
                  pourKind={pourKind}
                  isHoldingPour={isHoldingPour}
                  stirTrigger={stirTrigger}
                  iceDropTrigger={iceDropTrigger}
                  cameraPreset={cameraPreset}
                  onUserStir={(stirred) => {
                    setCoffee((prev) =>
                      prev.stirred === stirred ? prev : { ...prev, stirred }
                    );
                    soundFx.playSpoonStir();
                    setCoffeeStatusPill(
                      stirred ? "Diaduk rata dengan sendok bar" : "Lapisan dipisahkan kembali"
                    );
                  }}
                />
              </div>

              {/* Slim Live Liquid Layer Fill Meter */}
              <div
                aria-hidden="true"
                className="relative z-10 mx-auto mb-2 flex h-1.5 w-full max-w-[260px] overflow-hidden rounded-full bg-white/80 shadow-inner"
              >
                {coffee.syrup !== "syrup_none" ? (
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: "18%",
                      backgroundColor:
                        coffeeByCode.get(coffee.syrup)?.visualHex || "#9A4E31",
                    }}
                  />
                ) : null}
                {coffee.milk ? (
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: "48%",
                      backgroundColor: isBlack
                        ? "#4F2E1E"
                        : isCitrus
                          ? "#F09A28"
                          : isSparkling
                            ? "#93C9C2"
                            : "#E3D3BC",
                    }}
                  />
                ) : null}
                {coffee.bean ? (
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${20 + shotIndex * 5}%`,
                      backgroundColor:
                        coffeeByCode.get(coffee.bean)?.visualHex || "#3C2014",
                    }}
                  />
                ) : null}
              </div>

              {/* Real-Time Status Confirmation Pill */}
              <div className="relative z-10 hidden justify-center md:flex">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={coffeeStatusPill}
                    initial={{ opacity: 0, y: 5, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/95 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#232A26] shadow-[0_6px_18px_rgba(35,42,38,0.07)] backdrop-blur-md"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white">
                      <CheckMarkIcon className="h-2.5 w-2.5" />
                    </span>
                    <span>{coffeeStatusPill}</span>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Glossy Tactile Barista Action Dock */}
              <div className="relative z-10 mt-1.5 grid grid-cols-4 gap-1.5 md:mt-3 md:grid-cols-2 md:gap-2 lg:grid-cols-4">
                <button
                  type="button"
                  onPointerDown={startHoldPour}
                  onPointerUp={stopHoldPour}
                  onPointerLeave={stopHoldPour}
                  onPointerCancel={stopHoldPour}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      startHoldPour();
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === "Enter" || e.key === " ") stopHoldPour();
                  }}
                  className={`press-tactile min-h-11 rounded-full px-2 text-[11px] font-semibold md:px-3 md:text-xs ${
                    isHoldingPour
                      ? "btn-glossy-terracotta text-white"
                      : "btn-glossy-pearl text-[#232A26]"
                  }`}
                >
                  <span className="md:hidden">{isHoldingPour ? "Tuang..." : "Tuang"}</span>
                  <span className="hidden md:inline">
                    {isHoldingPour ? "Menuang..." : "Tahan Tuang"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isHot}
                  onClick={() => {
                    if (coffee.ice === "ice_none") {
                      updateCoffee(
                        { ice: "ice_normal" },
                        { dropIce: true },
                        "Es batu kristal dijatuhkan",
                        "+ Es Kristal"
                      );
                    } else {
                      triggerIceFx();
                      triggerStageBurst("+ Es Kristal", "sage");
                      setCoffeeStatusPill("Es batu kristal dijatuhkan lagi");
                    }
                  }}
                  className="btn-glossy-pearl press-tactile min-h-11 rounded-full px-2 text-[11px] font-semibold text-[#232A26] disabled:opacity-45 md:px-3 md:text-xs"
                >
                  <span className="md:hidden">Es Batu</span>
                  <span className="hidden md:inline">Jatuhkan Es</span>
                </button>

                <button
                  type="button"
                  disabled={coffeeFillFraction <= 0.05}
                  onClick={() => {
                    setStirTrigger((n) => n + 1);
                    soundFx.playSpoonStir();
                    const nextStir = !coffee.stirred;
                    setCoffee((prev) => ({ ...prev, stirred: nextStir }));
                    triggerStageBurst(nextStir ? "Diaduk Rata" : "Berlapis", "sage");
                    setCoffeeStatusPill(
                      nextStir ? "Diaduk rata dengan sendok bar" : "Lapisan dipisahkan"
                    );
                  }}
                  aria-pressed={Boolean(coffee.stirred)}
                  className={`press-tactile min-h-11 rounded-full px-2 text-[11px] font-semibold disabled:opacity-45 md:px-3 md:text-xs ${
                    coffee.stirred
                      ? "btn-glossy-sage text-white"
                      : "btn-glossy-pearl text-[#232A26]"
                  }`}
                >
                  <span className="md:hidden">{coffee.stirred ? "Pisah" : "Aduk"}</span>
                  <span className="hidden md:inline">
                    {coffee.stirred ? "Pisah Lapisan" : "Aduk Gelas"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleRandomizeCoffee}
                  className="btn-glossy-pearl press-tactile min-h-11 rounded-full px-2 text-[11px] font-semibold text-[#356854] md:px-3 md:text-xs"
                >
                  <span className="md:hidden">Acak</span>
                  <span className="hidden md:inline">Acak Barista</span>
                </button>
              </div>

              {/* Iconic WebByAnnie Desktop Centered 3D Puffed Bubble CTA (Sits Right on the Cafe Counter!) */}
              <div className="y2k-dock relative z-10 mx-auto mt-3.5 hidden max-w-[460px] items-center justify-between gap-3 rounded-full p-2 pl-5 lg:flex">
                <div>
                  <p className="text-[11px] font-bold text-[#45524B]">
                    {coffee.customName?.trim() || "Total Racikan Kopi"}
                  </p>
                  <p className="font-mono-spec text-lg font-bold text-[#232A26]">
                    {formatRupiah(coffeePrice)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCoffeeToCart}
                  className={`min-h-12 rounded-full px-6 text-sm font-bold ${
                    coffee.bean
                      ? "btn-puffed-sage"
                      : "btn-y2k-pill"
                  }`}
                >
                  {coffee.bean ? "Masukkan Keranjang" : "Pilih Biji Kopi Dulu"}
                </button>
              </div>
            </aside>
          </div>

          {/* ZONE 3 (Desktop Right Floating Retro-Pastel OS Window): LEMARI BAHAN */}
          <div className={`order-2 min-w-0 space-y-3 md:col-span-6 md:space-y-3.5 lg:order-3 lg:col-span-4 ${showRightWindow ? "" : "lg:invisible lg:pointer-events-none"}`}>
            {/* Mobile-only Active Layer Chips */}
            {activeCoffeeStack.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
                <span className="shrink-0 text-[11px] font-semibold text-[#525E57]">
                  Di gelas:
                </span>
                {activeCoffeeStack.map((chip) => (
                  <button
                    key={chip.code}
                    type="button"
                    onClick={chip.removable}
                    className="press-tactile inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#DCE6DF] bg-[#EAF2EC] py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-[#232A26]"
                  >
                    <CoffeeIngredientGlyph
                      code={chip.code}
                      hex={chip.hex}
                      className="h-4 w-4"
                    />
                    <span>{chip.label}</span>
                    <span className="text-[10px] text-[#525E57]" aria-hidden="true">
                      ×
                    </span>
                  </button>
                ))}
              </div>
            ) : null}

            {coffeeConstraint ? (
              <p
                role="status"
                className="rounded-[14px] border-[1.5px] border-[#232A26] bg-[#F9CBB8] px-4 py-2 text-xs font-semibold text-[#232A26]"
              >
                {coffeeConstraint}
              </p>
            ) : null}

            <PastelOSWindow
              title="LEMARI BAHAN.APP"
              badge={isLargeCup ? "350 ML" : "250 ML"}
              tone="mint"
              zIndex={frontWindow === "right" ? 24 : 14}
              onFocus={() => setFrontWindow("right")}
              onClose={() => setShowRightWindow(false)}
              bodyClassName="p-4 sm:p-4"
            >
              {/* Top Row: Temp & Size Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5">
                <div className="inline-flex rounded-full bg-[#F3EDE2]/90 p-0.5">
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
                          active ? "btn-glossy-sage text-white" : "text-[#525E57]"
                        }`}
                      >
                        {t === "ICED" ? "Dingin" : "Panas"}
                      </button>
                    );
                  })}
                </div>
                <div className="inline-flex rounded-full bg-[#F3EDE2]/90 p-0.5">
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
                        {sz === "REG" ? "250 ml" : "350 ml"}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3 Compact Inspector Tabs */}
              <div
                role="tablist"
                aria-label="Kelompok bahan kopi"
                className="grid grid-cols-3 rounded-full bg-[#F6F2EA] p-1"
              >
                {(
                  [
                    { key: "dasar", label: "Biji & Susu", filled: Boolean(coffee.bean || coffee.milk) },
                    {
                      key: "rasa",
                      label: "Sirup & Topping",
                      filled: coffee.syrup !== "syrup_none" || coffee.finishing !== "finish_none",
                    },
                    { key: "presisi", label: "Takaran", filled: coffee.ice !== "ice_none" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={coffeeTab === t.key}
                    onClick={() => setCoffeeTab(t.key)}
                    className={`press-tactile inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                      coffeeTab === t.key
                        ? "bg-white text-[#232A26] shadow-xs"
                        : "text-[#525E57] hover:text-[#232A26]"
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.filled ? (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#356854]"
                      />
                    ) : null}
                  </button>
                ))}
              </div>

              {/* Inspector Panel 1: Biji & Susu Visual Swatch Grids */}
              {coffeeTab === "dasar" ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Biji Kopi
                    </p>
                    <div className="grid grid-cols-2 gap-2">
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
                              active
                                ? updateCoffee(
                                    { bean: "" },
                                    undefined,
                                    `${shortLabel(opt.name)} dikeluarkan`
                                  )
                                : updateCoffee(
                                    { bean: opt.code },
                                    { pour: "espresso" },
                                    `${shortLabel(opt.name)} dituang`,
                                    `+ ${shortLabel(opt.name)}`
                                  )
                            }
                            className={`press-tactile relative flex items-center gap-2 rounded-[16px] border p-2.5 text-left ${
                              active
                                ? "border-[#356854] bg-[#EAF2EC] shadow-[0_4px_12px_rgba(53,104,84,0.12)]"
                                : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                            } disabled:opacity-45`}
                          >
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white"
                              >
                                <CheckMarkIcon className="h-2.5 w-2.5" />
                              </span>
                            ) : null}
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-2xs">
                              <CoffeeIngredientGlyph
                                code={opt.code}
                                hex={opt.visualHex}
                                className="h-6 w-6"
                              />
                            </span>
                            <span className={`min-w-0 flex-1 ${active ? "pr-4" : ""}`}>
                              <span className="block truncate text-xs font-semibold text-[#232A26]">
                                {shortLabel(opt.name)}
                              </span>
                              <span className="font-mono-spec block text-[10px] text-[#525E57]">
                                {opt.priceDelta > 0
                                  ? `+${opt.priceDelta / 1000}rb`
                                  : "Termasuk"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#F1EDE5] pt-3.5">
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Susu atau Mixer
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {coffeeByStep("milk").map((opt) => {
                        const active = coffee.milk === opt.code;
                        const disabled =
                          !opt.isAvailable ||
                          (isHot && Boolean(opt.visualMeta.icedOnly));
                        const pKind: PourKind = opt.visualMeta.isCitrus
                          ? "citrus"
                          : opt.visualMeta.isBlack
                            ? "espresso"
                            : "milk";
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={disabled}
                            onClick={() =>
                              active
                                ? updateCoffee(
                                    { milk: "" },
                                    undefined,
                                    `${shortLabel(opt.name)} dikeluarkan`
                                  )
                                : updateCoffee(
                                    { milk: opt.code },
                                    { pour: pKind },
                                    `${shortLabel(opt.name)} dituang`,
                                    `+ ${shortLabel(opt.name)}`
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
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-2xs">
                              <CoffeeIngredientGlyph
                                code={opt.code}
                                hex={opt.visualHex}
                                className="h-6 w-6"
                              />
                            </span>
                            <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                              {shortLabel(opt.name)}
                            </span>
                            <span className="font-mono-spec text-[10px] text-[#9A4E31]">
                              {opt.priceDelta > 0
                                ? `+${opt.priceDelta / 1000}rb`
                                : "Gratis"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Inspector Panel 2: Sirup & Topping */}
              {coffeeTab === "rasa" ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Sirup &amp; Pemanis Alami
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {coffeeByStep("syrup").map((opt) => {
                        const active = coffee.syrup === opt.code;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={!opt.isAvailable}
                            onClick={() =>
                              active && opt.code !== "syrup_none"
                                ? updateCoffee(
                                    { syrup: "syrup_none" },
                                    undefined,
                                    `${shortLabel(opt.name)} dilepas`
                                  )
                                : updateCoffee(
                                    { syrup: opt.code },
                                    opt.code === "syrup_none" ? undefined : { pour: "syrup" },
                                    opt.code === "syrup_none"
                                      ? "Tanpa sirup pemanis"
                                      : `${shortLabel(opt.name)} dituang`,
                                    opt.code === "syrup_none"
                                      ? undefined
                                      : `+ ${shortLabel(opt.name)}`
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
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-2xs">
                              <CoffeeIngredientGlyph
                                code={opt.code}
                                hex={opt.visualHex}
                                className="h-6 w-6"
                              />
                            </span>
                            <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-[#232A26]">
                              {shortLabel(opt.name)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#F1EDE5] pt-3.5">
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Topping &amp; Foam
                    </p>
                    <div className="grid grid-cols-2 gap-2">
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
                              active && opt.code !== "finish_none"
                                ? updateCoffee(
                                    { finishing: "finish_none" },
                                    undefined,
                                    `${shortLabel(opt.name)} dilepas`
                                  )
                                : updateCoffee(
                                    { finishing: opt.code },
                                    opt.code === "finish_jelly" ? { dropIce: true } : undefined,
                                    opt.code === "finish_none"
                                      ? "Polos tanpa topping"
                                      : `${shortLabel(opt.name)} ditambahkan`
                                  )
                            }
                            className={`press-tactile relative flex items-center gap-2.5 rounded-[16px] border p-2.5 text-left ${
                              active
                                ? "border-[#356854] bg-[#EAF2EC]"
                                : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                            } disabled:opacity-45`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
                              <CoffeeIngredientGlyph
                                code={opt.code}
                                hex={opt.visualHex}
                                className="h-6 w-6"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-[#232A26]">
                                {shortLabel(opt.name)}
                              </span>
                              <span className="font-mono-spec block text-[10px] text-[#9A4E31]">
                                {opt.priceDelta > 0
                                  ? `+${opt.priceDelta / 1000}rb`
                                  : "Gratis"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Inspector Panel 3: Precision Takaran Sliders & Ice Drop */}
              {coffeeTab === "presisi" ? (
                <div className="mt-4 space-y-4">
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
                          { pour: "espresso" },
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
                            undefined,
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
                          undefined,
                          `Level manis ${pct}%`
                        );
                      }}
                      className="teguk-slider mt-2 w-full"
                    />
                  </div>

                  {!isHot ? (
                    <div className="space-y-2 border-t border-[#F1EDE5] pt-3">
                      <span className="block text-xs font-semibold text-[#232A26]">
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
                                { dropIce: opt.code !== "ice_none" },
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
              ) : null}
            </PastelOSWindow>

            {/* Mobile & Tablet Capsule CTA (Desktop uses centered glossy capsule below floating glass) */}
            <div className="flex items-center justify-between gap-3 rounded-full bg-[#232A26] p-2 pl-5 text-white shadow-[0_12px_28px_rgba(35,42,38,0.14)] lg:hidden">
              <div>
                <p className="text-[11px] text-[#C5D1CA]">Total Racikan Kopi</p>
                <p className="font-mono-spec text-lg font-medium text-white">
                  {formatRupiah(coffeePrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCoffeeToCart}
                className={`press-tactile min-h-12 rounded-full px-6 text-sm font-semibold transition-colors ${
                  coffee.bean
                    ? "btn-glossy-sage text-white"
                    : "bg-[#DCE6DF] text-[#232A26] hover:bg-[#EAF2EC]"
                }`}
              >
                {coffee.bean ? "Masukkan Keranjang" : "Pilih Biji Kopi Dulu"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ====================================================================
          MODE 2: RACIK PIRING - 3-Zone Interactive Desktop World (Left OS Window + Unboxed Stoneware Plate + Right OS Window)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "piring" ? (
        <section
          aria-label="Racik Piring Warung"
          className="mt-2.5 grid grid-cols-1 items-start gap-3.5 md:mt-4 md:grid-cols-12 md:gap-5 lg:mt-4 lg:items-center lg:gap-5"
        >
          {/* ZONE 1 (Desktop Left Floating Retro-Pastel OS Window): MEJA DAPUR */}
          <div className={`order-3 min-w-0 md:col-span-12 lg:order-1 lg:col-span-3 ${showLeftWindow ? "" : "lg:invisible lg:pointer-events-none"}`}>
            <PastelOSWindow
              title="MEJA DAPUR.APP"
              badge={bowl.portionSize === "JUMBO" ? "JUMBO" : "REGULER"}
              tone="butter"
              zIndex={frontWindow === "left" ? 24 : 14}
              onFocus={() => setFrontWindow("left")}
              onClose={() => setShowLeftWindow(false)}
              bodyClassName="space-y-3.5 p-3.5"
            >
              {/* Photo Preset Quick Warung Plates */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5B4A42]">
                  Paket Warung Cepat
                </p>
                <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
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
                        className={`press-tactile flex min-h-11 items-center gap-2.5 rounded-[16px] border p-1.5 pr-3 text-left ${
                          active
                            ? "border-[#9A4E31] bg-[#F7ECE6] shadow-2xs"
                            : "border-white/90 bg-white/80 hover:bg-white"
                        }`}
                      >
                        <img
                          src={thumb}
                          alt={preset.name}
                          width={34}
                          height={34}
                          className="h-8 w-8 shrink-0 rounded-full object-cover shadow-2xs"
                        />
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#232A26]">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Removable Plate Stack */}
              <div className="border-t border-[#ECE1D9] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B4A42]">
                  Isi Piring ({activeBowlStack.length})
                </p>
                {activeBowlStack.length === 0 ? (
                  <p className="mt-1.5 rounded-[14px] bg-[#FAF7F2]/90 px-3 py-2 text-[11px] text-[#5B4A42]">
                    Piring kosong. Ketuk atau tarik lauk dari Etalase Lauk di kanan.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeBowlStack.map((chip) => (
                      <button
                        key={chip.code}
                        type="button"
                        onClick={chip.removable}
                        title={`Ketuk untuk melepas ${chip.label}`}
                        className="press-tactile inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#E7D8CE] bg-white py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-[#232A26] hover:border-[#A6281F]/40"
                      >
                        <img
                          src={chip.img}
                          alt={chip.label}
                          width={20}
                          height={20}
                          className={`h-4 w-4 object-contain ${
                            chip.isGreen
                              ? "hue-rotate-[72deg] saturate-[0.68] brightness-[0.86]"
                              : ""
                          }`}
                        />
                        <span>{chip.label}</span>
                        <span className="text-[10px] text-[#5B4A42]" aria-hidden="true">
                          ×
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Progressive Disclosure: Karakter Rasa & Nama Piring */}
              <details className="pastel-disclosure rounded-[18px] border border-white/90 bg-white/80">
                <summary className="flex min-h-11 items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-[#232A26]">
                    Karakter Rasa &amp; Simpan
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="font-mono-spec rounded-full bg-[#F7ECE6] px-2 py-0.5 text-[11px] font-medium text-[#9A4E31]">
                      ~{bowlProfile.totalKcal} kkal
                    </span>
                    <ChevronIcon className="disclosure-chevron h-3.5 w-3.5 text-[#525E57] transition-transform duration-200" />
                  </span>
                </summary>
                <div className="space-y-3 border-t border-[#ECE1D9] px-3.5 py-3">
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
                  <div className="space-y-2 border-t border-[#ECE1D9] pt-2.5">
                    <label
                      htmlFor="bowl-recipe-name"
                      className="block text-[11px] font-semibold text-[#232A26]"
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
                      className="min-h-10 w-full rounded-[12px] border border-[#E3DED5] bg-[#FAF7F2] px-3 text-xs text-[#232A26]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveBowlCard}
                      className="btn-glossy-pearl press-tactile min-h-10 w-full rounded-full text-xs font-semibold text-[#232A26]"
                    >
                      Simpan Resep
                    </button>
                  </div>
                </div>
              </details>
            </PastelOSWindow>
          </div>

          {/* ZONE 2 (Center UNBOXED Floating Ceramic Stoneware Stage on Desktop; Sticky on Phone) */}
          <div className="sticky top-[61px] z-20 order-1 -mx-3 bg-[#FAF6EF]/96 px-3 pb-2 pt-1 backdrop-blur-md md:top-20 md:col-span-6 md:m-0 md:bg-transparent md:p-0 md:backdrop-blur-none lg:static lg:order-2 lg:col-span-5">
            <aside className="relative min-w-0 overflow-hidden rounded-[24px] border border-[#EBDDD5] bg-[#F7ECE6] p-3 shadow-[0_12px_28px_rgba(91,74,66,0.09)] md:rounded-[30px] md:p-5 md:shadow-none lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
              {/* Desktop open-sky warm peach glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-8 -inset-y-6 hidden rounded-full blur-3xl lg:block"
                style={{
                  background:
                    "radial-gradient(circle at 50% 48%, rgba(255,252,247,0.92) 0%, rgba(247,236,230,0.52) 48%, rgba(255,252,247,0) 74%)",
                }}
              />

              {/* Giant Dreamy Parallax Italic Editorial Typography Behind Ceramic Plate */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 select-none overflow-hidden text-center font-editorial text-[clamp(2.6rem,6.2vw,5.8rem)] italic leading-none tracking-[-0.03em] text-[#9A4E31]/[0.12] transition-transform duration-300"
                style={{
                  transform: `translate3d(${parallax.x * -0.65}px, calc(-50% + ${parallax.y * -0.45}px), 0)`,
                }}
              >
                {hasBowlAnyContent ? activeProtShort.toLowerCase() : "piring warung"}
              </div>

              {/* Floating Top Meta Bar */}
              <div className="relative z-10 flex items-center justify-between gap-2 md:flex-wrap lg:justify-center lg:gap-2.5">
                <div className="min-w-0 lg:hidden">
                  <h2 className="truncate font-display text-base font-medium text-[#232A26] md:text-xl">
                    {bowl.customName?.trim() ||
                      (hasBowlAnyContent ? "Piring Warung" : "Piring Siap Ditata")}
                  </h2>
                  <p className="truncate text-[11px] font-medium text-[#5B4A42]">
                    {bowl.portionSize === "JUMBO" ? "Jumbo" : "Reguler"}
                    {hasBowlAnyContent
                      ? ` · ~${bowlProfile.totalKcal} kkal`
                      : " · Kosong"}
                  </p>
                </div>

                {/* Desktop Floating Plate Meta Pill */}
                <span className="hidden items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#232A26] shadow-xs backdrop-blur-md lg:inline-flex">
                  <span className="h-2 w-2 rounded-full bg-[#9A4E31]" />
                  <span>{bowl.portionSize === "JUMBO" ? "Porsi Jumbo" : "Porsi Reguler"}</span>
                  <span className="text-[#B8A59B]">·</span>
                  <span className="font-mono-spec text-[#9A4E31]">
                    {hasBowlAnyContent ? `~${bowlProfile.totalKcal} kkal` : "Piring Kosong"}
                  </span>
                </span>

                <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
                  {hasBowlAnyContent ? (
                    <button
                      type="button"
                      onClick={handleResetBowl}
                      className="btn-glossy-pearl press-tactile min-h-9 rounded-full px-3 text-[11px] font-semibold text-[#5B4A42] hover:text-[#232A26]"
                    >
                      Kosongkan
                    </button>
                  ) : null}
                  <span className="font-mono-spec shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#9A4E31] shadow-xs lg:hidden">
                    {formatRupiah(bowlPrice)}
                  </span>
                </div>
              </div>

              <div className="relative z-10 my-1 flex justify-center md:my-2 lg:my-3">
                <AnimatePresence>
                  {stageBurst && stageBurst.tone === "peach" ? (
                    <motion.span
                      key={stageBurst.id}
                      initial={{ opacity: 0, y: 12, scale: 0.85 }}
                      animate={{ opacity: 1, y: -12, scale: 1 }}
                      exit={{ opacity: 0, y: -26, scale: 0.92 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      aria-hidden="true"
                      className="btn-glossy-terracotta pointer-events-none absolute top-2 z-30 rounded-full px-3.5 py-1 text-[11px] font-semibold text-white"
                    >
                      {stageBurst.text}
                    </motion.span>
                  ) : null}
                </AnimatePresence>

                <BowlCanvas
                  config={bowl}
                  componentsByCode={bowlByCode}
                  dropPulseKey={dropPulseKey}
                  onDropIngredient={(stepKey, code, name) =>
                    plateIngredient(stepKey, code, name)
                  }
                  onClearSlot={(slot) => {
                    clearCascadeTimers();
                    setBowl((prev) => {
                      if (slot === "base") return { ...prev, base: "" };
                      if (slot === "protein") return { ...prev, protein: "" };
                      if (slot === "sauce") return { ...prev, sauce: "" };
                      return {
                        ...prev,
                        [slot]: slot === "veg" ? "veg_none" : "egg_none",
                      };
                    });
                    soundFx.playPlateDrop();
                    setBowlStatusPill("Item dilepas dari piring");
                  }}
                />
              </div>

              {/* Real-Time Status Pill */}
              <div className="relative z-10 hidden justify-center md:flex">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={bowlStatusPill}
                    initial={{ opacity: 0, y: 5, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/95 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#232A26] shadow-[0_6px_18px_rgba(91,74,66,0.08)] backdrop-blur-md"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#356854] text-white">
                      <CheckMarkIcon className="h-2.5 w-2.5" />
                    </span>
                    <span>{bowlStatusPill}</span>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Glossy Portion Toggle + Acak Chef Cascade */}
              <div className="relative z-10 mx-auto mt-1.5 flex max-w-[440px] items-center gap-2 md:mt-3">
                <div className="grid flex-1 grid-cols-2 rounded-full border border-white/90 bg-white/80 p-1 shadow-xs backdrop-blur-md">
                  {(["REGULER", "JUMBO"] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setBowl((prev) => ({ ...prev, portionSize: sz }));
                        setDropPulseKey((k) => k + 1);
                        soundFx.playPlateDrop();
                        setBowlStatusPill(
                          sz === "JUMBO"
                            ? "Porsi Jumbo diaktifkan"
                            : "Porsi Reguler dipilih"
                        );
                      }}
                      className={`press-tactile min-h-10 rounded-full px-2 text-[11px] font-semibold md:px-3 md:text-xs ${
                        (bowl.portionSize || "REGULER") === sz
                          ? "btn-glossy-terracotta text-white"
                          : "text-[#5B4A42]"
                      }`}
                    >
                      <span className="md:hidden">
                        {sz === "REGULER" ? "Reguler" : "Jumbo +6rb"}
                      </span>
                      <span className="hidden md:inline">
                        {sz === "REGULER" ? "Porsi Reguler" : "Porsi Jumbo (+6rb)"}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleRandomizeBowl}
                  className="btn-glossy-pearl press-tactile min-h-11 shrink-0 rounded-full px-4 text-[11px] font-semibold text-[#9A4E31] md:min-h-12 md:px-5 md:text-xs"
                >
                  <span className="md:hidden">Acak</span>
                  <span className="hidden md:inline">Acak Chef</span>
                </button>
              </div>

              {/* Iconic WebByAnnie Desktop Centered 3D Puffed Coral Bubble CTA */}
              <div className="y2k-dock relative z-10 mx-auto mt-3.5 hidden max-w-[460px] items-center justify-between gap-3 rounded-full p-2 pl-5 lg:flex">
                <div>
                  <p className="text-[11px] font-bold text-[#5B4A42]">
                    {bowl.customName?.trim() || "Total Piring Warung"}
                  </p>
                  <p className="font-mono-spec text-lg font-bold text-[#232A26]">
                    {formatRupiah(bowlPrice)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddBowlToCart}
                  className={`min-h-12 rounded-full px-6 text-sm font-bold ${
                    bowl.base && bowl.protein
                      ? "btn-puffed-coral"
                      : "btn-y2k-pill"
                  }`}
                >
                  {bowl.base && bowl.protein
                    ? "Masukkan Keranjang"
                    : !bowl.base
                      ? "Pilih Nasi / Mie Dulu"
                      : "Pilih Lauk Utama Dulu"}
                </button>
              </div>
            </aside>
          </div>

          {/* ZONE 3 (Desktop Right Floating Retro-Pastel OS Window): ETALASE LAUK */}
          <div className={`order-2 min-w-0 space-y-3 md:col-span-6 md:space-y-3.5 lg:order-3 lg:col-span-4 ${showRightWindow ? "" : "lg:invisible lg:pointer-events-none"}`}>
            {/* Mobile-only Active Plate Chips */}
            {activeBowlStack.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
                <span className="shrink-0 text-[11px] font-semibold text-[#5B4A42]">
                  Di piring:
                </span>
                {activeBowlStack.map((chip) => (
                  <button
                    key={chip.code}
                    type="button"
                    onClick={chip.removable}
                    className="press-tactile inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#E7D8CE] bg-[#F7ECE6] py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-[#232A26]"
                  >
                    <img
                      src={chip.img}
                      alt={chip.label}
                      width={18}
                      height={18}
                      className={`h-4 w-4 object-contain ${
                        chip.isGreen
                          ? "hue-rotate-[72deg] saturate-[0.68] brightness-[0.86]"
                          : ""
                      }`}
                    />
                    <span>{chip.label}</span>
                    <span className="text-[10px] text-[#5B4A42]" aria-hidden="true">
                      ×
                    </span>
                  </button>
                ))}
              </div>
            ) : null}

            <PastelOSWindow
              title="ETALASE LAUK.APP"
              badge="TARIK / KETUK"
              tone="peach"
              zIndex={frontWindow === "right" ? 24 : 14}
              onFocus={() => setFrontWindow("right")}
              onClose={() => setShowRightWindow(false)}
              bodyClassName="p-4 sm:p-4"
            >
              <div
                role="tablist"
                aria-label="Kelompok lauk warung"
                className="grid grid-cols-3 rounded-full bg-[#F6F2EA] p-1"
              >
                {(
                  [
                    { key: "utama", label: "Nasi & Lauk", filled: Boolean(bowl.base || bowl.protein) },
                    {
                      key: "sambal",
                      label: "Sayur & Sambal",
                      filled: Boolean(
                        (bowl.veg && bowl.veg !== "veg_none") || bowl.sauce
                      ),
                    },
                    {
                      key: "pelengkap",
                      label: "Telur & Krenyes",
                      filled: bowl.egg !== "egg_none" || bowl.toppings.length > 0,
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={bowlTab === t.key}
                    onClick={() => setBowlTab(t.key)}
                    className={`press-tactile inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                      bowlTab === t.key
                        ? "bg-white text-[#232A26] shadow-xs"
                        : "text-[#525E57] hover:text-[#232A26]"
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.filled ? (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#9A4E31]"
                      />
                    ) : null}
                  </button>
                ))}
              </div>

              {/* Bowl Tab 1: Nasi & Etalase Lauk Utama (Draggable!) */}
              {bowlTab === "utama" ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      <span className="lg:hidden">Pilih Nasi atau Mie</span>
                      <span className="hidden lg:inline">
                        Nasi atau Mie (ketuk atau tarik ke piring)
                      </span>
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {bowlByStep("base").map((opt) => {
                        const active = bowl.base === opt.code;
                        const thumb =
                          (opt.visualMeta.imagePath as string) ||
                          "/images/lauk/cutout-nasi-jeruk.png";
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            draggable
                            onDragStart={(e) =>
                              attachBowlDrag(e, "base", opt.code, opt.name)
                            }
                            disabled={!opt.isAvailable}
                            onClick={() =>
                              plateIngredient("base", opt.code, opt.name)
                            }
                            className={`press-tactile relative flex items-center gap-2.5 rounded-[16px] border p-2.5 text-left ${
                              active
                                ? "border-[#9A4E31] bg-[#F7ECE6]"
                                : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                            } disabled:opacity-45`}
                          >
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#9A4E31] text-white"
                              >
                                <CheckMarkIcon className="h-2.5 w-2.5" />
                              </span>
                            ) : null}
                            <img
                              src={thumb}
                              alt={opt.name}
                              width={40}
                              height={40}
                              className="h-10 w-10 shrink-0 rounded-full object-cover shadow-2xs"
                            />
                            <span className={`min-w-0 flex-1 ${active ? "pr-4" : ""}`}>
                              <span className="block truncate text-xs font-semibold text-[#232A26]">
                                {shortLabel(opt.name)}
                              </span>
                              <span className="font-mono-spec block text-[10px] text-[#9A4E31]">
                                {formatRupiah(opt.priceDelta)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#F1EDE5] pt-3.5">
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Etalase Lauk Utama
                    </p>
                    <div className="grid grid-cols-3 gap-2">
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
                            draggable
                            onDragStart={(e) =>
                              attachBowlDrag(e, "protein", opt.code, opt.name)
                            }
                            disabled={!opt.isAvailable}
                            onClick={() =>
                              plateIngredient("protein", opt.code, opt.name)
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
                            <span className="flex h-13 w-13 items-center justify-center rounded-full bg-white p-1 shadow-xs">
                              <img
                                src={cutout}
                                alt={opt.name}
                                width={52}
                                height={52}
                                className="h-full w-full object-contain drop-shadow-[0_3px_5px_rgba(35,42,38,0.16)]"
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
              ) : null}

              {/* Bowl Tab 2: Sayur & Sambal */}
              {bowlTab === "sambal" ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Sayur Pendamping
                    </p>
                    <div className="grid grid-cols-2 gap-2">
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
                            draggable={opt.code !== "veg_none"}
                            onDragStart={(e) =>
                              attachBowlDrag(e, "veg", opt.code, opt.name)
                            }
                            disabled={!opt.isAvailable}
                            onClick={() =>
                              plateIngredient("veg", opt.code, opt.name)
                            }
                            className={`press-tactile relative flex items-center gap-2.5 rounded-[16px] border p-2.5 text-left ${
                              active
                                ? "border-[#356854] bg-[#EAF2EC]"
                                : "border-[#E3DED5] bg-[#FAF7F2] hover:bg-[#F3EDE2]"
                            } disabled:opacity-45`}
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-1">
                              {cutout ? (
                                <img
                                  src={cutout}
                                  alt={opt.name}
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <CoffeeIngredientGlyph
                                  code="syrup_none"
                                  className="h-6 w-6"
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-[#232A26]">
                                {shortLabel(opt.name)}
                              </span>
                              <span className="font-mono-spec block text-[10px] text-[#356854]">
                                {opt.priceDelta > 0
                                  ? `+${opt.priceDelta / 1000}rb`
                                  : "Polos"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-[#F1EDE5] pt-3.5">
                    <p className="text-xs font-semibold text-[#525E57]">
                      Pilihan Sambal &amp; Level Pedas
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {bowlByStep("sauce").map((opt) => {
                        const active = bowl.sauce === opt.code;
                        const isGreen = opt.code === "sauce_ijo";
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            draggable
                            onDragStart={(e) =>
                              attachBowlDrag(e, "sauce", opt.code, opt.name)
                            }
                            disabled={!opt.isAvailable}
                            onClick={() =>
                              plateIngredient("sauce", opt.code, opt.name)
                            }
                            className={`press-tactile flex items-center gap-2 rounded-[14px] border px-2.5 py-2 text-left ${
                              active
                                ? "border-[#9A4E31] bg-[#F7ECE6]"
                                : "border-[#E3DED5] bg-[#FAF7F2]"
                            }`}
                          >
                            <img
                              src="/images/lauk/cutout-sambal-merah.png"
                              alt={opt.name}
                              width={28}
                              height={28}
                              className={`h-7 w-7 shrink-0 object-contain ${
                                isGreen
                                  ? "hue-rotate-[72deg] saturate-[0.68] brightness-[0.86]"
                                  : ""
                              }`}
                            />
                            <span className="truncate text-xs font-semibold text-[#232A26]">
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
                            soundFx.playPlateDrop();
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
              ) : null}

              {/* Bowl Tab 3: Telur, Perkedel & Kerupuk */}
              {bowlTab === "pelengkap" ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#525E57]">
                      Telur &amp; Perkedel
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {bowlByStep("egg").map((opt) => {
                        const active = bowl.egg === opt.code;
                        const cutout =
                          opt.code === "egg_none"
                            ? null
                            : getCutoutPath(
                                opt,
                                "/images/lauk/cutout-telur-mata-sapi.png"
                              );
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            draggable={opt.code !== "egg_none"}
                            onDragStart={(e) =>
                              attachBowlDrag(e, "egg", opt.code, opt.name)
                            }
                            onClick={() =>
                              plateIngredient("egg", opt.code, opt.name)
                            }
                            className={`press-tactile flex items-center gap-2.5 rounded-[16px] border p-2.5 text-left ${
                              active
                                ? "border-[#9A4E31] bg-[#F7ECE6]"
                                : "border-[#E3DED5] bg-[#FAF7F2]"
                            }`}
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-1">
                              {cutout ? (
                                <img
                                  src={cutout}
                                  alt={opt.name}
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <CoffeeIngredientGlyph
                                  code="syrup_none"
                                  className="h-6 w-6"
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-[#232A26]">
                                {shortLabel(opt.name)}
                              </span>
                              <span className="font-mono-spec block text-[10px] text-[#9A4E31]">
                                {opt.priceDelta > 0
                                  ? `+${opt.priceDelta / 1000}rb`
                                  : "Polos"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#F1EDE5] pt-3.5">
                    <p className="text-xs font-semibold text-[#525E57]">
                      Pelengkap Krenyes
                    </p>
                    <div className="flex flex-wrap gap-2">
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
                </div>
              ) : null}
            </PastelOSWindow>

            {/* Mobile & Tablet Capsule CTA (Desktop uses centered glossy terracotta capsule below plate) */}
            <div className="flex items-center justify-between gap-3 rounded-full bg-[#232A26] p-2 pl-5 text-white shadow-[0_12px_28px_rgba(35,42,38,0.14)] lg:hidden">
              <div>
                <p className="text-[11px] text-[#DFC8BC]">Total Piring Warung</p>
                <p className="font-mono-spec text-lg font-medium text-white">
                  {formatRupiah(bowlPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBowlToCart}
                className={`press-tactile min-h-12 rounded-full px-6 text-sm font-semibold transition-colors ${
                  bowl.base && bowl.protein
                    ? "btn-glossy-terracotta text-white"
                    : "bg-[#F7ECE6] text-[#232A26] hover:bg-[#EFE0D7]"
                }`}
              >
                {bowl.base && bowl.protein
                  ? "Masukkan Keranjang"
                  : !bowl.base
                    ? "Pilih Nasi / Mie Dulu"
                    : "Pilih Lauk Utama Dulu"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ====================================================================
          MODE 3: MENU INTERAKTIF (Dreamy Editorial 3-Column Floating Desktop Gallery)
          ==================================================================== */}
      {!loading && !errorMsg && mode === "menu" ? (
        <section aria-label="Menu Siap Saji" className="mt-5 space-y-5">
          {savedRecipes.length > 0 ? (
            <PastelOSWindow
              title="KARTU RESEP.APP"
              badge={`${savedRecipes.length} RESEP`}
              tone="butter"
              bodyClassName="p-3.5"
            >
              <div className="flex gap-3 overflow-x-auto pb-1">
                {savedRecipes.map((card) => (
                  <div
                    key={card.id}
                    className="flex min-w-56 flex-col justify-between rounded-[18px] border border-white/95 bg-white/90 p-3.5 shadow-2xs"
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
                        className="btn-glossy-sage press-tactile min-h-9 rounded-full px-3.5 text-[11px] font-semibold text-white"
                      >
                        Pesan Lagi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </PastelOSWindow>
          ) : null}

          {/* Interactive Mood & Craving Discovery Window + Glossy Random Pairing Concierge */}
          <PastelOSWindow
            title="PANDUAN SELERA.APP"
            badge={`${filteredItems.length} MENU`}
            tone="lavender"
            bodyClassName="p-3.5 sm:p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <span className="shrink-0 text-xs font-semibold text-[#525E57]">
                  Selera:
                </span>
                {MENU_MOOD_CHIPS.map((chip) => {
                  const active = activeMood === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setActiveMood(chip.key);
                        setActiveCategory("all");
                      }}
                      className={`press-tactile min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? "btn-glossy-sage text-white"
                          : "btn-glossy-pearl text-[#232A26]"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handlePickRandomPairing}
                className="btn-glossy-terracotta press-tactile inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white"
              >
                <span>Pilihkan Pasangan</span>
              </button>
            </div>

            {/* Interactive Random Pairing Card */}
            <AnimatePresence>
              {pairingPick ? (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="mt-3.5 flex flex-col justify-between gap-3 rounded-[20px] border border-white/95 bg-[#EAF2EC]/90 p-3.5 shadow-xs sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center -space-x-2">
                      <img
                        src={pairingPick.drink.visualKey}
                        alt={pairingPick.drink.name}
                        width={44}
                        height={44}
                        className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-xs"
                      />
                      <img
                        src={pairingPick.food.visualKey}
                        alt={pairingPick.food.name}
                        width={44}
                        height={44}
                        className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-xs"
                      />
                    </div>
                    <div>
                      <p className="font-mono-spec text-[10px] font-medium uppercase tracking-wider text-[#356854]">
                        Rekomendasi Kopi + Warung
                      </p>
                      <p className="text-sm font-semibold text-[#232A26]">
                        {pairingPick.drink.name} + {pairingPick.food.name}
                      </p>
                      <p className="font-mono-spec text-xs font-medium text-[#9A4E31]">
                        {formatRupiah(
                          pairingPick.drink.basePrice + pairingPick.food.basePrice
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePickRandomPairing}
                      className="btn-glossy-pearl press-tactile min-h-10 rounded-full px-3.5 text-xs font-semibold text-[#232A26]"
                    >
                      Acak Lagi
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        handleQuickAddMenuItem(pairingPick.drink, e.currentTarget);
                        handleQuickAddMenuItem(pairingPick.food, e.currentTarget);
                        setPairingPick(null);
                      }}
                      className="btn-glossy-sage press-tactile min-h-10 rounded-full px-4 text-xs font-semibold text-white"
                    >
                      Tambah Keduanya
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </PastelOSWindow>

          {/* Contextual Smart Pairing Strip when cart has only Drink or only Food */}
          {smartPairings.length > 0 ? (
            <div className="pastel-os-window rounded-[22px] p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#232A26]">
                  Pasangan cocok buat melengkapi pesanan meja Anda
                </p>
                <span className="font-mono-spec text-[11px] font-medium text-[#9A4E31]">
                  1-ketuk tambah
                </span>
              </div>
              <div className="mt-2.5 flex gap-2.5 overflow-x-auto pb-0.5">
                {smartPairings.map((pair) => (
                  <div
                    key={pair.id}
                    className="flex min-w-56 shrink-0 items-center justify-between gap-2.5 rounded-[18px] border border-white/95 bg-white/90 p-2.5 shadow-2xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={pair.visualKey}
                        alt={pair.name}
                        width={42}
                        height={42}
                        className="h-10 w-10 shrink-0 rounded-[12px] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#232A26]">
                          {pair.name}
                        </p>
                        <p className="font-mono-spec text-[11px] font-medium text-[#9A4E31]">
                          {formatRupiah(pair.basePrice)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleQuickAddMenuItem(pair, e.currentTarget)}
                      aria-label={`Tambah pasangan ${pair.name}`}
                      className="btn-glossy-sage press-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Kategori menu"
              className="flex flex-nowrap gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
                className={`press-tactile inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-xs font-semibold ${
                  activeCategory === "all"
                    ? "btn-glossy-sage text-white"
                    : "btn-glossy-pearl text-[#232A26]"
                }`}
              >
                <img
                  src={CATEGORY_PHOTOS.all}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-full object-cover"
                />
                <span>Semua ({items.length})</span>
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
                      ? "btn-glossy-sage text-white"
                      : "btn-glossy-pearl text-[#232A26]"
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
                className="min-h-11 w-full rounded-full border border-white/95 bg-white/85 px-4 text-sm text-[#232A26] shadow-xs backdrop-blur-md placeholder:text-[#525E57]"
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="pastel-os-window rounded-[24px] p-10 text-center">
              <p className="font-editorial text-2xl italic text-[#232A26]">
                Menu tidak ditemukan
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                  setActiveMood("all");
                }}
                className="btn-glossy-sage press-tactile mt-3 min-h-10 rounded-full px-5 text-xs font-semibold text-white"
              >
                Tampilkan Semua Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item, idx) => {
                const inCart = getCartEntryForMenuItem(item.id);
                return (
                  <article
                    key={item.id}
                    className={`pastel-os-window photo-zoom-frame flex items-center gap-3.5 rounded-[24px] p-3.5 transition-all duration-200 hover:-translate-y-1 ${
                      inCart
                        ? "ring-2 ring-[#356854]/45"
                        : ""
                    } ${item.isAvailable ? "" : "opacity-60"}`}
                  >
                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => openItemModal(item)}
                      className="relative shrink-0 overflow-hidden rounded-[16px] text-left"
                      aria-label={`Lihat detail dan opsi ${item.name}`}
                    >
                      <MenuPhoto
                        src={item.visualKey}
                        alt={item.name}
                        priority={idx < 10}
                        className="h-20 w-20 sm:h-24 sm:w-24"
                      />
                      {item.isSignature ? (
                        <span className="font-mono-spec absolute left-1.5 top-1.5 rounded-full bg-[#232A26]/85 px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-white">
                          Andalan
                        </span>
                      ) : null}
                    </button>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <button
                        type="button"
                        disabled={!item.isAvailable}
                        onClick={() => openItemModal(item)}
                        className="text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate font-display text-base font-medium leading-snug text-[#232A26]">
                            {item.name}
                          </h3>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#525E57]">
                          {item.description}
                        </p>
                      </button>

                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono-spec block whitespace-nowrap text-sm font-medium text-[#9A4E31]">
                            {formatRupiah(item.basePrice)}
                          </span>
                          <span className="block truncate text-[11px] text-[#525E57]">
                            ~{item.prepMinutes} mnt
                            {item.modifiers.length > 0 ? (
                              <span className="hidden sm:inline"> · Bisa atur rasa</span>
                            ) : null}
                          </span>
                        </div>

                        {!item.isAvailable ? (
                          <span className="shrink-0 rounded-full bg-[#F3EDE2] px-3 py-1.5 text-xs font-semibold text-[#525E57]">
                            Habis
                          </span>
                        ) : inCart ? (
                          <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#356854] bg-[#EAF2EC] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(inCart.latestClientId, -1)}
                              aria-label={`Kurangi ${item.name}`}
                              className="press-tactile flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#232A26] hover:bg-[#FAF7F2]"
                            >
                              -
                            </button>
                            <span className="font-mono-spec w-6 text-center text-xs font-semibold text-[#232A26]">
                              {inCart.totalQty}
                            </span>
                            <button
                              type="button"
                              onClick={(e) =>
                                handleQuickAddMenuItem(item, e.currentTarget)
                              }
                              aria-label={`Tambah satu lagi ${item.name}`}
                              className="press-tactile flex h-9 w-9 items-center justify-center rounded-full bg-[#356854] text-sm font-semibold text-white hover:bg-[#295242]"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.modifiers.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => openItemModal(item)}
                                className="btn-glossy-pearl press-tactile min-h-10 rounded-full px-3 text-xs font-semibold text-[#232A26]"
                              >
                                Atur
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={(e) =>
                                handleQuickAddMenuItem(item, e.currentTarget)
                              }
                              aria-label={`Tambah cepat ${item.name}`}
                              className="btn-glossy-sage press-tactile inline-flex min-h-10 min-w-10 items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold text-white sm:px-3.5"
                            >
                              <span aria-hidden="true">+</span>
                              <span className="hidden sm:inline">Tambah</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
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
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm leading-relaxed text-[#525E57]">
                  {selectedItem.description}
                </p>
                {selectedItem.station === "BARISTA" &&
                selectedItem.categorySlug !== "bukan-kopi" ? (
                  <button
                    type="button"
                    onClick={() => handleRemixMenuIn3D(selectedItem)}
                    className="press-tactile inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#DCE6DF] bg-[#EAF2EC] px-3.5 text-xs font-semibold text-[#356854] hover:bg-[#DCEBE0]"
                  >
                    <CoffeeCupIcon className="h-3.5 w-3.5" />
                    <span>Racik di Studio 3D</span>
                  </button>
                ) : null}
              </div>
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

      {/* Playful Floating Bottom Retro-Pastel Desktop OS Dock (Desktop Only, Sits on Cafe Counter!) */}
      {!showPortal ? (
        <nav
          aria-label="Dock Cepat TEGUK OS"
          className={`y2k-dock fixed left-1/2 z-30 hidden -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-2 lg:flex ${
            cartItems.length > 0 ? "bottom-20" : "bottom-4"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode("kopi");
              setShowLeftWindow(true);
              setShowRightWindow(true);
            }}
            className={`btn-y2k-pill inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${
              mode === "kopi" ? "!bg-[#C7E8D2]" : ""
            }`}
          >
            <CoffeeCupIcon className="h-3.5 w-3.5" />
            <span>Bar Kopi</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("piring");
              setShowLeftWindow(true);
              setShowRightWindow(true);
            }}
            className={`btn-y2k-pill inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${
              mode === "piring" ? "!bg-[#F9CBB8]" : ""
            }`}
          >
            <BowlIcon className="h-3.5 w-3.5" />
            <span>Dapur Warung</span>
          </button>

          <button
            type="button"
            onClick={() => setMode("menu")}
            className={`btn-y2k-pill inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${
              mode === "menu" ? "!bg-[#E4D7F5]" : ""
            }`}
          >
            <span>Buku Menu</span>
          </button>

          {mode !== "menu" ? (
            <>
              <span aria-hidden="true" className="mx-1 h-5 w-[1.5px] bg-[#232A26]/25" />

              <button
                type="button"
                onClick={() => {
                  setShowLeftWindow((v) => !v);
                  setFrontWindow("left");
                }}
                aria-pressed={showLeftWindow}
                className={`btn-y2k-pill min-h-9 rounded-full px-3 text-xs font-bold ${
                  showLeftWindow ? "!bg-[#FBE8A6]" : "opacity-75"
                }`}
              >
                {mode === "kopi" ? "Resep" : "Paket"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRightWindow((v) => !v);
                  setFrontWindow("right");
                }}
                aria-pressed={showRightWindow}
                className={`btn-y2k-pill min-h-9 rounded-full px-3 text-xs font-bold ${
                  showRightWindow ? "!bg-[#CBE0F7]" : "opacity-75"
                }`}
              >
                {mode === "kopi" ? "Bahan" : "Etalase"}
              </button>
            </>
          ) : null}

          {showEditorialIntro ? (
            <>
              <span aria-hidden="true" className="mx-1 h-5 w-[1.5px] bg-[#232A26]/25" />
              <button
                type="button"
                onClick={() => setShowPortal(true)}
                className="btn-y2k-pill min-h-9 rounded-full px-3 text-xs font-bold"
              >
                Pintu Depan
              </button>
            </>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
