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

function getPhoto(comp: BuilderComponentDTO | undefined, fallback: string): string {
  const path = comp?.visualMeta?.imagePath;
  if (typeof path === "string" && path.startsWith("/")) return path;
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
  const hasVeg = veg && veg.code !== "veg_none";
  const hasEgg = egg && egg.code !== "egg_none";

  const basePhoto = getPhoto(base, "/images/lauk/nasi-daun-jeruk.jpg");
  const proteinPhoto = getPhoto(protein, "/images/lauk/ayam-goreng-suwir.jpg");
  const vegPhoto = getPhoto(veg, "/images/lauk/tumis-orek-sayur.jpg");
  const eggPhoto = getPhoto(egg, "/images/lauk/telur-sambal-gorengan.jpg");

  return (
    <div className="flex flex-col items-center">
      {/* Real Overhead Ceramic Plate + Banana Leaf Stage */}
      <div
        className="relative flex h-[286px] w-[286px] items-center justify-center rounded-full border-[5px] border-[#D7DCD4] bg-[#FAFBF9] shadow-[0_14px_34px_rgba(20,23,21,0.14)] sm:h-[310px] sm:w-[310px]"
        role="img"
        aria-label={`Piring Warung berisi ${base?.name || ""}, ${protein?.name || ""}`}
      >
        {/* Inner stoneware rim */}
        <div className="relative h-[252px] w-[252px] overflow-hidden rounded-full border border-[#E2E6DF] bg-[#F3F5F1] sm:h-[274px] sm:w-[274px]">
          {/* Natural Banana Leaf liner */}
          <div
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-[#1E4B32]/40"
            style={{
              background:
                "repeating-linear-gradient(128deg, #275B3D 0px, #275B3D 9px, #214F35 10px, #214F35 12px)",
            }}
          />

          {/* Base Carb real overhead photo (center-bottom) */}
          <motion.div
            key={base?.code}
            initial={{ scale: 0.84, opacity: 0 }}
            animate={{ scale: isJumbo ? 1.07 : 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="absolute bottom-5 left-1/2 h-[126px] w-[126px] -translate-x-1/2 overflow-hidden rounded-full border-2 border-white/85 shadow-[0_8px_18px_rgba(0,0,0,0.28)] sm:h-[138px] sm:w-[138px]"
          >
            <img
              src={basePhoto}
              alt={base?.name || "Nasi"}
              width={160}
              height={160}
              className="h-full w-full scale-[1.52] object-cover"
            />
          </motion.div>

          {/* Main Protein real overhead photo (upper-left focal spot) */}
          <AnimatePresence mode="popLayout">
            <motion.div
              key={protein?.code}
              initial={{ y: -28, scale: 0.78, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="absolute left-5 top-6 h-[112px] w-[112px] overflow-hidden rounded-full border-2 border-white/90 shadow-[0_10px_22px_rgba(0,0,0,0.34)] sm:h-[122px] sm:w-[122px]"
            >
              <img
                src={proteinPhoto}
                alt={protein?.name || "Lauk Utama"}
                width={140}
                height={140}
                className="h-full w-full scale-[1.52] object-cover"
              />
            </motion.div>
          </AnimatePresence>

          {/* Veg / Side Dish real overhead photo (upper-right) */}
          <AnimatePresence>
            {hasVeg ? (
              <motion.button
                key={veg.code}
                type="button"
                title={`Ketuk untuk melepas ${veg.name}`}
                onClick={() => onClearSlot?.("veg")}
                initial={{ y: -24, scale: 0.72, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.65, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className="group absolute right-5 top-8 h-[88px] w-[88px] overflow-hidden rounded-full border-2 border-white/90 shadow-[0_8px_18px_rgba(0,0,0,0.3)] sm:h-[96px] sm:w-[96px]"
              >
                <img
                  src={vegPhoto}
                  alt={veg.name}
                  width={120}
                  height={120}
                  className="h-full w-full scale-[1.42] object-cover"
                />
                <span className="sr-only">Hapus {veg.name} dari piring</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* Egg / Gorengan real overhead photo (lower-right) */}
          <AnimatePresence>
            {hasEgg ? (
              <motion.button
                key={egg.code}
                type="button"
                title={`Ketuk untuk melepas ${egg.name}`}
                onClick={() => onClearSlot?.("egg")}
                initial={{ y: -20, scale: 0.72, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.65, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className="absolute bottom-7 right-6 h-[78px] w-[78px] overflow-hidden rounded-full border-2 border-white/90 shadow-[0_8px_18px_rgba(0,0,0,0.32)] sm:h-[84px] sm:w-[84px]"
              >
                <img
                  src={eggPhoto}
                  alt={egg.name}
                  width={100}
                  height={100}
                  className="h-full w-full scale-[1.35] object-cover"
                />
                <span className="sr-only">Hapus {egg.name} dari piring</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* Sambal accent saucer (lower-left) */}
          <motion.div
            key={sauce?.code}
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="absolute bottom-10 left-6 flex h-12 w-12 items-center justify-center rounded-full border-2 border-white shadow-[0_6px_14px_rgba(0,0,0,0.34)]"
            style={{ backgroundColor: sauce?.visualHex || "#B5281C" }}
          >
            <span className="text-[10px] font-bold text-white">
              Lv {spiceLevel}
            </span>
          </motion.div>
        </div>
      </div>

      {/* Active Plated Ingredients Strip */}
      <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[11px] font-semibold">
        <span className="rounded-full border border-[#D8DDD6] bg-white px-2.5 py-0.5 text-[#141715]">
          {base?.name} {isJumbo ? "(Jumbo)" : ""}
        </span>
        <span className="rounded-full bg-[#E4EFE9] px-2.5 py-0.5 text-[#1B4D3E]">
          {protein?.name}
        </span>
        {hasVeg ? (
          <span className="rounded-full border border-[#D8DDD6] bg-white px-2.5 py-0.5 text-[#4B534D]">
            {veg.name}
          </span>
        ) : null}
        <span
          className={`rounded-full px-2.5 py-0.5 ${
            spiceLevel >= 2
              ? "bg-[#FCEAE8] text-[#B42318]"
              : "bg-[#F5EBE1] text-[#8C5225]"
          }`}
        >
          {sauce?.name} · Lv {spiceLevel}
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
    { label: "Gurih", value: metrics.savory, color: "#8C5225" },
    { label: "Pedas", value: metrics.spice, color: "#B42318" },
    { label: "Aroma Rempah", value: metrics.aroma, color: "#4B534D" },
    { label: "Kesegaran", value: metrics.freshness, color: "#1B4D3E" },
  ];

  return (
    <div className="rounded-[14px] border border-[#D8DDD6] bg-[#F7F8F6] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#141715]">Karakter Rasa Piring</p>
        <span className="tabular-nums text-xs font-medium text-[#4B534D]">
          ~{kcal} kkal
        </span>
      </div>
      <div className="mt-2.5 space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-[11px] font-medium text-[#4B534D]">
              <span>{row.label}</span>
              <span className="tabular-nums">{row.value}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE2DA]">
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
