"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { BowlRecipeConfig, BuilderComponentDTO } from "@/lib/types";

export function computeBowlProfile(
  config: BowlRecipeConfig,
  componentsByCode: Map<string, BuilderComponentDTO>
) {
  const codes = [
    config.base,
    config.protein,
    config.veg || "veg_none",
    config.sauce,
    config.spice,
    config.egg,
    ...config.toppings,
  ];
  const hasAnything = Boolean(
    config.base ||
      config.protein ||
      (config.veg && config.veg !== "veg_none") ||
      config.sauce ||
      (config.egg && config.egg !== "egg_none") ||
      config.toppings.length > 0
  );

  if (!hasAnything) {
    return {
      totalKcal: 0,
      metrics: { savory: 0, spice: 0, aroma: 0, freshness: 0 },
    };
  }

  const sums = { savory: 10, spice: 10, aroma: 10, freshness: 10 };
  let totalKcal = config.portionSize === "JUMBO" && config.base ? 130 : 0;

  for (const code of codes) {
    if (!code) continue;
    const comp = componentsByCode.get(code);
    if (!comp) continue;
    totalKcal += comp.kcal;
    sums.savory += comp.taste.savory || 0;
    sums.spice += comp.taste.spice || 0;
    sums.aroma += comp.taste.aroma || 0;
    sums.freshness += comp.taste.freshness || 0;
  }

  const clamp = (v: number) => Math.max(5, Math.min(98, Math.round(v)));
  return {
    totalKcal,
    metrics: {
      savory: clamp(sums.savory),
      spice: clamp(sums.spice),
      aroma: clamp(sums.aroma),
      freshness: clamp(sums.freshness),
    },
  };
}

export function getCutoutPath(
  comp: BuilderComponentDTO | undefined,
  fallback: string
): string {
  const cutout = comp?.visualMeta?.cutoutPath;
  if (typeof cutout === "string" && cutout.startsWith("/")) return cutout;
  const img = comp?.visualMeta?.imagePath;
  if (typeof img === "string" && img.startsWith("/")) return img;
  return fallback;
}

export function BowlCanvas({
  config,
  componentsByCode,
  onClearSlot,
  onDropIngredient,
  dropPulseKey = 0,
}: {
  config: BowlRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
  onClearSlot?: (slot: "base" | "protein" | "veg" | "egg" | "sauce") => void;
  onDropIngredient?: (stepKey: string, code: string, name: string) => void;
  dropPulseKey?: number;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [dragOver, setDragOver] = useState(false);

  const base = config.base ? componentsByCode.get(config.base) : undefined;
  const protein = config.protein ? componentsByCode.get(config.protein) : undefined;
  const veg =
    config.veg && config.veg !== "veg_none"
      ? componentsByCode.get(config.veg)
      : undefined;
  const sauce = config.sauce ? componentsByCode.get(config.sauce) : undefined;
  const spice = componentsByCode.get(config.spice);
  const egg =
    config.egg && config.egg !== "egg_none"
      ? componentsByCode.get(config.egg)
      : undefined;

  const spiceLevel = (spice?.visualMeta.level as number) ?? 1;
  const isJumbo = config.portionSize === "JUMBO";
  const isGreenSambal = sauce?.code === "sauce_ijo";
  const hasKerupuk = config.toppings.includes("top_kerupuk");
  const hasBawang = config.toppings.includes("top_bawang");

  const isPlateEmpty =
    !base && !protein && !veg && !egg && !sauce && !hasKerupuk && !hasBawang;

  const baseCutout = getCutoutPath(base, "/images/lauk/cutout-nasi-jeruk.png");
  const proteinCutout = getCutoutPath(protein, "/images/lauk/cutout-ayam-suwir.png");
  const vegCutout = getCutoutPath(veg, "/images/lauk/cutout-orek-tempe.png");
  const eggCutout = getCutoutPath(egg, "/images/lauk/cutout-telur-mata-sapi.png");
  const sambalCutout = getCutoutPath(sauce, "/images/lauk/cutout-sambal-merah.png");

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!dragOver) setDragOver(true);
  }

  function handleDragLeave() {
    setDragOver(false);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    try {
      const raw = e.dataTransfer.getData("application/x-teguk-bowl");
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        stepKey: string;
        code: string;
        name: string;
      };
      onDropIngredient?.(parsed.stepKey, parsed.code, parsed.name);
    } catch {
      // Ignore invalid payload
    }
  }

  return (
    <div
      className="flex w-full flex-col items-center py-0.5 lg:py-2"
      style={{ perspective: "960px" }}
    >
      {/* Overhead Studio Stoneware Dining Scene (Compact on phone, full-scale on tablet/desktop) */}
      <motion.div
        key={`plate-pulse-${dropPulseKey}`}
        initial={dropPulseKey > 0 ? { scale: 0.988, y: 2 } : false}
        animate={{
          scale: dragOver ? 1.03 : 1,
          y: 0,
          rotateX: tilt.rx,
          rotateY: tilt.ry,
        }}
        transition={{ type: "spring", stiffness: 250, damping: 20 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative flex w-full max-w-[230px] items-center justify-center px-2 py-1 md:max-w-[300px] md:py-3 lg:max-w-[390px] lg:px-3 lg:py-4"
        role="img"
        aria-label={
          isPlateEmpty
            ? "Piring keramik beralas daun pisang masih kosong. Ketuk atau tarik lauk di sebelah kanan untuk menata piring Anda."
            : `Piring keramik berisi ${[base?.name, protein?.name, veg?.name, egg?.name, sauce?.name].filter(Boolean).join(", ")}.`
        }
      >
        {dragOver ? (
          <div className="pointer-events-none absolute inset-x-0 -top-1 z-40 flex justify-center">
            <span className="rounded-full bg-[#9A4E31] px-4 py-1.5 text-xs font-semibold text-white shadow-md">
              Lepas di sini untuk menata ke piring
            </span>
          </div>
        ) : null}

        {/* Subtle Impact Ripple Ring when a dish lands on the plate */}
        <AnimatePresence>
          {dropPulseKey > 0 && !isPlateEmpty ? (
            <motion.div
              key={`ripple-${dropPulseKey}`}
              aria-hidden="true"
              initial={{ scale: 0.78, opacity: 0.55 }}
              animate={{ scale: 1.12, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-4 rounded-full border-2 border-[#9A4E31]/45"
            />
          ) : null}
        </AnimatePresence>

        {/* Sculptural Ceramic Stoneware Plate */}
        <div
          className={`relative flex aspect-square w-[172px] items-center justify-center rounded-full transition-shadow duration-300 md:w-[258px] lg:w-[348px] ${
            dragOver
              ? "ring-4 ring-[#9A4E31]/35"
              : base && protein
                ? "ring-2 ring-[#356854]/25"
                : ""
          }`}
          style={{
            background:
              "radial-gradient(circle at 28% 24%, #FFFDF9 0%, #F5EFE4 56%, #DFD5C5 88%, #CBBFA9 100%)",
            boxShadow:
              "0 26px 48px rgba(68, 52, 42, 0.22), 0 8px 18px rgba(68, 52, 42, 0.12), inset 0 2px 4px rgba(255,255,255,0.95)",
          }}
        >
          {/* Subtle Artisan Ceramic Glaze Rim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-full border border-[#D8CBB8]/65"
          />

          {/* Inner Recessed Plate Well */}
          <div
            className="relative h-[84%] w-[84%] overflow-hidden rounded-full"
            style={{
              background:
                "radial-gradient(circle at 35% 30%, #FAF5EC 0%, #EFE6D8 72%, #DFD3C1 100%)",
              boxShadow: "inset 0 6px 18px rgba(56, 44, 34, 0.18)",
            }}
          >
            {/* Fresh Organic Banana Leaf Liner */}
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 30% 24%, #3B7C50 0%, #275B38 56%, #1B4228 100%)",
                boxShadow:
                  "0 2px 6px rgba(15, 36, 22, 0.28), inset 0 0 20px rgba(8, 22, 13, 0.42)",
              }}
            />
            {/* Banana Leaf Natural Veins + Soft Sheen */}
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full opacity-28"
              style={{
                background:
                  "repeating-linear-gradient(122deg, transparent 0px, transparent 8px, rgba(190, 232, 198, 0.4) 9px, transparent 11px)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 26% 22%, rgba(255,255,255,0.16) 0%, transparent 52%)",
              }}
            />

            {/* EMPTY PLATE INVITATION GUIDES */}
            <AnimatePresence>
              {isPlateEmpty ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.25 }}
                  className="pointer-events-none absolute inset-3 z-10 flex flex-col items-center justify-center rounded-full border border-dashed border-white/35 px-3 text-center lg:inset-4 lg:px-6"
                >
                  <span className="font-mono-spec rounded-full bg-black/25 px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-widest text-white/95 backdrop-blur-xs lg:px-3 lg:py-1 lg:text-[10px]">
                    Piring Kosong
                  </span>
                  <p className="mt-1.5 hidden text-xs font-medium leading-relaxed text-white/90 md:block lg:mt-2.5">
                    Ketuk atau tarik nasi, lauk, dan sambal di kanan untuk menata piringmu.
                  </p>
                  <p className="mt-1 text-[10px] font-medium leading-snug text-white/90 md:hidden">
                    Pilih lauk di bawah
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* 1. Rice / Noodle Base (Generous bottom-center portion, tap to remove) */}
            <AnimatePresence>
              {base ? (
                <motion.button
                  key={base.code}
                  type="button"
                  title={`Ketuk untuk melepas ${base.name}`}
                  onClick={() => onClearSlot?.("base")}
                  initial={{ y: -38, scale: 0.78, opacity: 0 }}
                  animate={{ y: 0, scale: isJumbo ? 1.12 : 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="absolute bottom-3 left-1/2 z-10 h-[56%] w-[56%] -translate-x-1/2 transition-transform hover:scale-[1.03] active:scale-95"
                >
                  <img
                    src={baseCutout}
                    alt={base.name}
                    width={190}
                    height={190}
                    className={`h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(8,22,12,0.58)] ${
                      base.code === "base_nasi_merem"
                        ? "sepia-[0.26] saturate-[1.32]"
                        : base.code === "base_mie_tek"
                          ? "sepia-[0.4] saturate-[1.52]"
                          : ""
                    }`}
                  />
                  {/* Crispy golden bawang goreng specks over rice when enabled */}
                  {hasBawang ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[26%] rounded-full"
                      style={{
                        backgroundImage:
                          "radial-gradient(#9B4C1D 1.8px, transparent 1.8px), radial-gradient(#C87A35 1.5px, transparent 1.5px)",
                        backgroundSize: "14px 14px",
                        backgroundPosition: "0 0, 7px 6px",
                        opacity: 0.78,
                      }}
                    />
                  ) : null}
                  <span className="sr-only">Hapus {base.name}</span>
                </motion.button>
              ) : null}
            </AnimatePresence>

            {/* 2. Main Protein (Generous upper-left hero portion, tap to remove) */}
            <AnimatePresence>
              {protein ? (
                <motion.button
                  key={protein.code}
                  type="button"
                  title={`Ketuk untuk melepas ${protein.name}`}
                  onClick={() => onClearSlot?.("protein")}
                  initial={{ x: 46, y: -42, rotate: 12, scale: 0.72, opacity: 0 }}
                  animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 290, damping: 17 }}
                  className="absolute left-5 top-5 z-20 h-[48%] w-[48%] transition-transform hover:scale-[1.03] active:scale-95"
                >
                  <img
                    src={proteinCutout}
                    alt={protein.name}
                    width={170}
                    height={170}
                    className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(8,22,12,0.6)]"
                  />
                  <span className="sr-only">Hapus {protein.name}</span>
                </motion.button>
              ) : null}
            </AnimatePresence>

            {/* 3. Vegetable Side (Upper-right portion, tap to remove) */}
            <AnimatePresence>
              {veg ? (
                <motion.button
                  key={veg.code}
                  type="button"
                  title={`Ketuk untuk melepas ${veg.name}`}
                  onClick={() => onClearSlot?.("veg")}
                  initial={{ x: 34, y: -34, rotate: -10, scale: 0.72, opacity: 0 }}
                  animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ scale: 0.65, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="absolute right-5 top-6 z-20 h-[40%] w-[40%] transition-transform hover:scale-[1.04] active:scale-95"
                >
                  <img
                    src={vegCutout}
                    alt={veg.name}
                    width={136}
                    height={136}
                    className="h-full w-full object-contain drop-shadow-[0_10px_16px_rgba(8,22,12,0.54)]"
                  />
                  <span className="sr-only">Hapus {veg.name}</span>
                </motion.button>
              ) : null}
            </AnimatePresence>

            {/* 4. Egg / Perkedel (Bottom-right portion, tap to remove) */}
            <AnimatePresence>
              {egg ? (
                <motion.button
                  key={egg.code}
                  type="button"
                  title={`Ketuk untuk melepas ${egg.name}`}
                  onClick={() => onClearSlot?.("egg")}
                  initial={{ x: 26, y: -28, scale: 0.72, opacity: 0 }}
                  animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  exit={{ scale: 0.65, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="absolute bottom-5 right-5 z-30 h-[38%] w-[38%] transition-transform hover:scale-[1.04] active:scale-95"
                >
                  <img
                    src={eggCutout}
                    alt={egg.name}
                    width={120}
                    height={120}
                    className="h-full w-full object-contain drop-shadow-[0_10px_16px_rgba(8,22,12,0.56)]"
                  />
                  <span className="sr-only">Hapus {egg.name}</span>
                </motion.button>
              ) : null}
            </AnimatePresence>

            {/* 5. Sambal Dollop on Leaf (natural earthy green for Sambal Ijo, never neon!) */}
            <AnimatePresence>
              {sauce ? (
                <motion.button
                  key={sauce.code}
                  type="button"
                  title={`Ketuk untuk melepas ${sauce.name}`}
                  onClick={() => onClearSlot?.("sauce")}
                  initial={{ scale: 0.55, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.55, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 340, damping: 16 }}
                  className="absolute bottom-6 left-6 z-30 h-[26%] w-[26%] transition-transform hover:scale-105 active:scale-95"
                >
                  <img
                    src={sambalCutout}
                    alt={sauce.name}
                    width={84}
                    height={84}
                    className={`h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(8,22,12,0.55)] ${
                      isGreenSambal
                        ? "hue-rotate-[72deg] saturate-[0.68] brightness-[0.86]"
                        : ""
                    }`}
                  />
                  <span className="sr-only">Hapus {sauce.name}</span>
                </motion.button>
              ) : null}
            </AnimatePresence>

            {/* Warm Rising Aroma Steam Wisps once hot food is plated */}
            {base || protein ? (
              <motion.svg
                viewBox="0 0 160 160"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.14, 0.3, 0.14], y: [2, -5, 2] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-0 z-30 h-full w-full"
              >
                <path
                  d="M56 106 C48 88, 66 72, 58 50"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M100 98 C92 80, 110 64, 102 44"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
              </motion.svg>
            ) : null}
          </div>
        </div>

        {/* Artisan Ceramic Side Dish: Handcrafted Sambal Ramekin (appears filled when sambal chosen) */}
        <AnimatePresence>
          {sauce ? (
            <motion.div
              initial={{ scale: 0.7, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.7, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              className="absolute bottom-1 right-0 z-30 flex flex-col items-center lg:bottom-2 lg:right-1"
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#E9DDD0] p-1 lg:h-16 lg:w-16 lg:p-1.5"
                style={{
                  background:
                    "radial-gradient(circle at 30% 30%, #FFFDF9 0%, #EFE6D8 100%)",
                  boxShadow: "0 10px 20px rgba(68, 52, 42, 0.2)",
                }}
              >
                <img
                  src={sambalCutout}
                  alt={sauce.name}
                  width={48}
                  height={48}
                  className={`h-full w-full object-contain ${
                    isGreenSambal
                      ? "hue-rotate-[72deg] saturate-[0.68] brightness-[0.86]"
                      : ""
                  }`}
                />
              </div>
              <span
                className={`font-mono-spec -mt-2 rounded-full px-2 py-0.5 text-[9px] font-semibold text-white shadow-xs lg:px-2.5 lg:text-[10px] ${
                  spiceLevel >= 3
                    ? "bg-[#A61E14]"
                    : spiceLevel === 2
                      ? "bg-[#9A4E31]"
                      : "bg-[#232A26]"
                }`}
              >
                Lv {spiceLevel}
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Crisp Kerupuk / Bawang Pill Badge tucked cleanly at bottom-left when selected */}
        <AnimatePresence>
          {hasKerupuk || hasBawang ? (
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 6 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="absolute bottom-3 left-1 z-30 rounded-full border border-[#E7D3C7] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#232A26] shadow-sm backdrop-blur-xs"
            >
              {hasKerupuk && hasBawang
                ? "+ Kerupuk & Bawang"
                : hasKerupuk
                  ? "+ Kerupuk Putih"
                  : "+ Bawang Goreng"}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
