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
      {/* Overhead Stoneware Plate on Dark Teak Counter Stage */}
      <div
        className="relative flex h-[296px] w-[296px] items-center justify-center rounded-full sm:h-[322px] sm:w-[322px]"
        style={{
          background:
            "radial-gradient(circle at 32% 28%, #FAF7F1 0%, #EAE3D6 64%, #D2C8B6 100%)",
          boxShadow:
            "0 24px 48px rgba(0, 0, 0, 0.52), inset 0 2px 4px rgba(255,255,255,0.85), inset 0 -6px 14px rgba(24,26,23,0.18)",
        }}
        role="img"
        aria-label={`Piring Warung berisi ${base?.name || ""}, ${protein?.name || ""}`}
      >
        {/* Inner stoneware plate well */}
        <div
          className="relative h-[254px] w-[254px] overflow-hidden rounded-full sm:h-[276px] sm:w-[276px]"
          style={{
            boxShadow: "inset 0 6px 18px rgba(24, 26, 23, 0.22)",
          }}
        >
          {/* Textured natural banana leaf liner with organic leaf ribs */}
          <div
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full"
            style={{
              background:
                "radial-gradient(circle at 30% 25%, #2D6B44 0%, #1F5133 55%, #163C25 100%)",
              boxShadow: "inset 0 0 22px rgba(8, 22, 13, 0.52)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full opacity-35"
            style={{
              background:
                "repeating-linear-gradient(124deg, transparent 0px, transparent 8px, rgba(162, 214, 174, 0.35) 9px, transparent 11px)",
            }}
          />

          {/* 1. Fluffy Rice / Base Dome (real cutout resting directly on banana leaf) */}
          <motion.div
            key={base?.code}
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: isJumbo ? 1.12 : 1, opacity: 1 }}
            transition={{ type: "spring", duration: 0.44, bounce: 0.14 }}
            className="pointer-events-none absolute bottom-3 left-1/2 z-10 h-[142px] w-[142px] -translate-x-1/2 sm:h-[154px] sm:w-[154px]"
          >
            <img
              src={baseCutout}
              alt={base?.name || "Nasi"}
              width={160}
              height={160}
              className={`h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(6,16,10,0.58)] ${
                base?.code === "base_nasi_merem"
                  ? "sepia-[0.28] saturate-[1.35]"
                  : base?.code === "base_mie_tek"
                    ? "sepia-[0.42] saturate-[1.6]"
                    : ""
              }`}
            />
          </motion.div>

          {/* 2. Main Protein Organic Cutout (upper-left hero portion) */}
          <AnimatePresence mode="popLayout">
            <motion.div
              key={protein?.code}
              initial={{ y: -22, scale: 0.84, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", duration: 0.42, bounce: 0.16 }}
              className="pointer-events-none absolute left-3 top-4 z-20 h-[132px] w-[132px] sm:h-[144px] sm:w-[144px]"
            >
              <img
                src={proteinCutout}
                alt={protein?.name || "Lauk Utama"}
                width={150}
                height={150}
                className="h-full w-full object-contain drop-shadow-[0_12px_16px_rgba(6,16,10,0.62)]"
              />
            </motion.div>
          </AnimatePresence>

          {/* 3. Sayur Etalase Cutout (upper-right, tap to remove) */}
          <AnimatePresence>
            {hasVeg && veg ? (
              <motion.button
                key={veg.code}
                type="button"
                title={`Ketuk untuk melepas ${veg.name}`}
                onClick={() => onClearSlot?.("veg")}
                initial={{ y: -18, scale: 0.8, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.72, opacity: 0 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                className="group absolute right-3 top-6 z-20 h-[106px] w-[106px] transition-transform hover:scale-105 active:scale-95 sm:h-[116px] sm:w-[116px]"
              >
                <img
                  src={vegCutout}
                  alt={veg.name}
                  width={120}
                  height={120}
                  className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(6,16,10,0.58)]"
                />
                <span className="sr-only">Hapus {veg.name} dari piring</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* 4. Egg / Perkedel Organic Cutout (lower-right, overlapping rice edge naturally) */}
          <AnimatePresence>
            {hasEgg && egg ? (
              <motion.button
                key={egg.code}
                type="button"
                title={`Ketuk untuk melepas ${egg.name}`}
                onClick={() => onClearSlot?.("egg")}
                initial={{ y: -16, scale: 0.8, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.72, opacity: 0 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.16 }}
                className="group absolute bottom-6 right-4 z-30 h-[96px] w-[96px] transition-transform hover:scale-105 active:scale-95 sm:h-[104px] sm:w-[104px]"
              >
                <img
                  src={eggCutout}
                  alt={egg.name}
                  width={110}
                  height={110}
                  className="h-full w-full object-contain drop-shadow-[0_10px_16px_rgba(6,16,10,0.62)]"
                />
                <span className="sr-only">Hapus {egg.name} dari piring</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* 5. Real Sambal Dollop Cutout (lower-left) */}
          <motion.div
            key={sauce?.code}
            initial={{ scale: 0.78, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.12 }}
            className="pointer-events-none absolute bottom-9 left-5 z-30 h-[66px] w-[66px] sm:h-[72px] sm:w-[72px]"
          >
            <img
              src={sambalCutout}
              alt={sauce?.name || "Sambal"}
              width={76}
              height={76}
              className={`h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(6,16,10,0.62)] ${
                isGreenSambal ? "hue-rotate-[88deg] saturate-[1.1]" : ""
              }`}
            />
            <span className="font-mono-spec absolute -bottom-1 -right-1 rounded-[4px] bg-[#141A17] px-1.5 py-0.5 text-[10px] font-medium text-[#E8B87E] ring-1 ring-[#EFEBE3]/25">
              Lv {spiceLevel}
            </span>
          </motion.div>
        </div>
      </div>

      {/* Active Plated Summary Strip */}
      <div className="mt-4 flex flex-wrap justify-center gap-1.5 font-mono-spec text-[11px]">
        <span className="border border-[#EFEBE3]/20 bg-[#1F2B25] px-2.5 py-1 text-[#EFEBE3]">
          {base?.name} {isJumbo ? "(Jumbo)" : ""}
        </span>
        <span className="border border-[#E8B87E]/40 bg-[#2B241B] px-2.5 py-1 text-[#E8B87E]">
          {protein?.name}
        </span>
        {hasVeg && veg ? (
          <span className="border border-[#EFEBE3]/20 bg-[#1F2B25] px-2.5 py-1 text-[#C4D0C7]">
            {veg.name}
          </span>
        ) : null}
        <span className="border border-[#EFEBE3]/20 bg-[#2E1A18] px-2.5 py-1 text-[#F8B4AD]">
          {sauce?.name} / Lv {spiceLevel}
        </span>
      </div>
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
    { label: "Gurih", value: metrics.savory, color: "#E8B87E" },
    { label: "Pedas", value: metrics.spice, color: "#E6685C" },
    { label: "Aroma Rempah", value: metrics.aroma, color: "#B8C7BE" },
    { label: "Kesegaran", value: metrics.freshness, color: "#6DC29A" },
  ];

  return (
    <div className="border-t border-[#EFEBE3]/14 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono-spec text-xs font-medium uppercase tracking-wider text-[#E8B87E]">
          Karakter Rasa Piring
        </p>
        <span className="font-mono-spec text-xs text-[#B9C4BC]">
          ~{kcal} kkal
        </span>
      </div>
      <div className="mt-3 space-y-2.5">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-xs text-[#C4D0C7]">
              <span>{row.label}</span>
              <span className="font-mono-spec">{row.value}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden bg-[#EFEBE3]/12">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${row.value}%`, backgroundColor: row.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
