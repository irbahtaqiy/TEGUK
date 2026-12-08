"use client";

import React from "react";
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
  const sums = { savory: 10, spice: 10, aroma: 10, freshness: 10 };
  let totalKcal = config.portionSize === "JUMBO" ? 130 : 0;

  for (const code of codes) {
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

function getCutout(comp: BuilderComponentDTO | undefined, fallback: string): string {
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
}: {
  config: BowlRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
  onClearSlot?: (slot: "veg" | "egg") => void;
}) {
  const base = componentsByCode.get(config.base);
  const protein = componentsByCode.get(config.protein);
  const veg = componentsByCode.get(config.veg || "veg_none");
  const sauce = componentsByCode.get(config.sauce);
  const spice = componentsByCode.get(config.spice);
  const egg = componentsByCode.get(config.egg);

  const spiceLevel = (spice?.visualMeta.level as number) ?? 1;
  const isJumbo = config.portionSize === "JUMBO";
  const hasVeg = Boolean(veg && veg.code !== "veg_none");
  const hasEgg = Boolean(egg && egg.code !== "egg_none");
  const isGreenSambal = sauce?.code === "sauce_ijo";

  const baseCutout = getCutout(base, "/images/lauk/cutout-nasi-jeruk.png");
  const proteinCutout = getCutout(protein, "/images/lauk/cutout-ayam-suwir.png");
  const vegCutout = getCutout(veg, "/images/lauk/cutout-orek-tempe.png");
  const eggCutout = getCutout(egg, "/images/lauk/cutout-telur-mata-sapi.png");
  const sambalCutout = getCutout(sauce, "/images/lauk/cutout-sambal-merah.png");

  return (
    <div className="flex flex-col items-center">
      {/* Sunlit Warm Stoneware Ceramic Plate on Soft Pastel Peach Stage */}
      <div
        className="relative flex h-[284px] w-[284px] items-center justify-center rounded-full sm:h-[304px] sm:w-[304px]"
        style={{
          background:
            "radial-gradient(circle at 30% 25%, #FFFFFF 0%, #F4EFE6 62%, #DDD4C5 100%)",
          boxShadow:
            "0 22px 44px rgba(91, 74, 66, 0.18), 0 6px 14px rgba(91, 74, 66, 0.1), inset 0 2px 4px rgba(255,255,255,0.92)",
        }}
        role="img"
        aria-label={`Piring Warung berisi ${base?.name || ""}, ${protein?.name || ""}`}
      >
        {/* Inner stoneware rim */}
        <div
          className="relative h-[244px] w-[244px] overflow-hidden rounded-full sm:h-[262px] sm:w-[262px]"
          style={{
            boxShadow: "inset 0 5px 14px rgba(52, 46, 38, 0.18)",
          }}
        >
          {/* Natural Banana Leaf liner */}
          <div
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full"
            style={{
              background:
                "radial-gradient(circle at 32% 26%, #33754C 0%, #245A38 58%, #1A4329 100%)",
              boxShadow: "inset 0 0 18px rgba(10, 26, 15, 0.44)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full opacity-30"
            style={{
              background:
                "repeating-linear-gradient(124deg, transparent 0px, transparent 8px, rgba(176, 224, 186, 0.38) 9px, transparent 11px)",
            }}
          />

          {/* 1. Fluffy Rice Dome */}
          <motion.div
            key={base?.code}
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: isJumbo ? 1.12 : 1, opacity: 1 }}
            transition={{ type: "spring", duration: 0.42, bounce: 0.14 }}
            className="pointer-events-none absolute bottom-3 left-1/2 z-10 h-[136px] w-[136px] -translate-x-1/2 sm:h-[148px] sm:w-[148px]"
          >
            <img
              src={baseCutout}
              alt={base?.name || "Nasi"}
              width={150}
              height={150}
              className={`h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(8,22,12,0.48)] ${
                base?.code === "base_nasi_merem"
                  ? "sepia-[0.28] saturate-[1.35]"
                  : base?.code === "base_mie_tek"
                    ? "sepia-[0.42] saturate-[1.6]"
                    : ""
              }`}
            />
          </motion.div>

          {/* 2. Main Protein Cutout */}
          <AnimatePresence mode="popLayout">
            <motion.div
              key={protein?.code}
              initial={{ y: -20, scale: 0.85, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
              className="pointer-events-none absolute left-3 top-4 z-20 h-[126px] w-[126px] sm:h-[136px] sm:w-[136px]"
            >
              <img
                src={proteinCutout}
                alt={protein?.name || "Lauk Utama"}
                width={140}
                height={140}
                className="h-full w-full object-contain drop-shadow-[0_10px_16px_rgba(8,22,12,0.52)]"
              />
            </motion.div>
          </AnimatePresence>

          {/* 3. Sayur Cutout (tap to remove) */}
          <AnimatePresence>
            {hasVeg && veg ? (
              <motion.button
                key={veg.code}
                type="button"
                title={`Ketuk untuk melepas ${veg.name}`}
                onClick={() => onClearSlot?.("veg")}
                initial={{ y: -16, scale: 0.82, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.72, opacity: 0 }}
                transition={{ type: "spring", duration: 0.38, bounce: 0.15 }}
                className="absolute right-3 top-6 z-20 h-[102px] w-[102px] transition-transform hover:scale-105 active:scale-95 sm:h-[110px] sm:w-[110px]"
              >
                <img
                  src={vegCutout}
                  alt={veg.name}
                  width={112}
                  height={112}
                  className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(8,22,12,0.48)]"
                />
                <span className="sr-only">Hapus {veg.name} dari piring</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* 4. Egg / Perkedel Cutout (tap to remove) */}
          <AnimatePresence>
            {hasEgg && egg ? (
              <motion.button
                key={egg.code}
                type="button"
                title={`Ketuk untuk melepas ${egg.name}`}
                onClick={() => onClearSlot?.("egg")}
                initial={{ y: -14, scale: 0.82, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.72, opacity: 0 }}
                transition={{ type: "spring", duration: 0.38, bounce: 0.15 }}
                className="absolute bottom-6 right-4 z-30 h-[92px] w-[92px] transition-transform hover:scale-105 active:scale-95 sm:h-[100px] sm:w-[100px]"
              >
                <img
                  src={eggCutout}
                  alt={egg.name}
                  width={104}
                  height={104}
                  className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(8,22,12,0.52)]"
                />
                <span className="sr-only">Hapus {egg.name} dari piring</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* 5. Sambal Dollop Cutout */}
          <motion.div
            key={sauce?.code}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", duration: 0.34, bounce: 0.12 }}
            className="pointer-events-none absolute bottom-8 left-5 z-30 h-[62px] w-[62px] sm:h-[68px] sm:w-[68px]"
          >
            <img
              src={sambalCutout}
              alt={sauce?.name || "Sambal"}
              width={70}
              height={70}
              className={`h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(8,22,12,0.52)] ${
                isGreenSambal ? "hue-rotate-[88deg] saturate-[1.1]" : ""
              }`}
            />
            <span className="font-mono-spec absolute -bottom-1 -right-1 rounded-full bg-[#232A26] px-1.5 py-0.5 text-[10px] font-medium text-white">
              Lv {spiceLevel}
            </span>
          </motion.div>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-[#5B4A42]">
        {base?.name}
        {isJumbo ? " (Jumbo)" : ""} · {protein?.name}
        {hasVeg && veg ? ` · ${veg.name}` : ""}
      </p>
    </div>
  );
}

export function BowlTasteBars({
  metrics,
  kcal,
}: {
  metrics: { savory: number; spice: number; aroma: number; freshness: number };
  kcal: number;
}) {
  const rows = [
    { label: "Gurih", value: metrics.savory, color: "#9A4E31" },
    { label: "Pedas", value: metrics.spice, color: "#C64536" },
    { label: "Rempah", value: metrics.aroma, color: "#525E57" },
    { label: "Segar", value: metrics.freshness, color: "#356854" },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-semibold text-[#232A26]">
        <span>Karakter Rasa Piring</span>
        <span className="font-mono-spec text-[#525E57]">~{kcal} kkal</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#525E57]">
              <span>{row.label}</span>
              <span className="font-mono-spec">{row.value}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE4DA]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${row.value}%`, backgroundColor: row.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
