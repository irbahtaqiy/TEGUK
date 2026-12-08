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
  onClearSlot?: (slot: "veg" | "egg") => void;
  onDropIngredient?: (stepKey: string, code: string, name: string) => void;
  dropPulseKey?: number;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [dragOver, setDragOver] = useState(false);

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
  const hasKerupuk = config.toppings.includes("top_kerupuk");
  const hasBawang = config.toppings.includes("top_bawang");

  const baseCutout = getCutoutPath(base, "/images/lauk/cutout-nasi-jeruk.png");
  const proteinCutout = getCutoutPath(protein, "/images/lauk/cutout-ayam-suwir.png");
  const vegCutout = getCutoutPath(veg, "/images/lauk/cutout-orek-tempe.png");
  const eggCutout = getCutoutPath(egg, "/images/lauk/cutout-telur-mata-sapi.png");
  const sambalCutout = getCutoutPath(sauce, "/images/lauk/cutout-sambal-merah.png");

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 12 });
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
      className="flex w-full flex-col items-center"
      style={{ perspective: "960px" }}
    >
      {/* Interactive 3D-Tilt Bento Warung Tray + HTML5 Drag-and-Drop Landing Target */}
      <motion.div
        key={`tray-pulse-${dropPulseKey}`}
        initial={dropPulseKey > 0 ? { scale: 0.985, y: 3 } : false}
        animate={{
          scale: dragOver ? 1.025 : 1,
          y: 0,
          rotateX: tilt.rx,
          rotateY: tilt.ry,
        }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative w-full max-w-[430px] rounded-[28px] border-2 p-4 transition-colors duration-200 ${
          dragOver
            ? "border-[#9A4E31] bg-[#FFF8F2] shadow-[0_24px_54px_rgba(154,78,49,0.22)]"
            : "border-[#E5D5CB] bg-[#FBF4EE] shadow-[0_18px_42px_rgba(91,74,66,0.14)]"
        }`}
        role="img"
        aria-label={`Baki Warung interaktif berisi ${base?.name || ""}, ${protein?.name || ""}. Anda dapat menarik kartu lauk langsung ke baki ini.`}
      >
        {dragOver ? (
          <div className="pointer-events-none absolute inset-x-0 -top-3.5 z-40 flex justify-center">
            <span className="rounded-full bg-[#9A4E31] px-3.5 py-1 text-xs font-semibold text-white shadow-md">
              Lepas di sini untuk menata ke piring
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-[1fr_88px] items-center gap-3 sm:grid-cols-[1fr_100px]">
          {/* Recessed Main Bento Plate Well */}
          <div className="relative flex aspect-square items-center justify-center rounded-[22px] border border-[#EADCD3] bg-[#F2E5DC]/80 p-2.5 shadow-[inset_0_3px_10px_rgba(91,74,66,0.09)]">
            {/* Warm Ceramic Stoneware Plate */}
            <div
              className="relative flex h-full w-full items-center justify-center rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 30% 25%, #FFFFFF 0%, #F4EFE6 64%, #DDD4C5 100%)",
                boxShadow:
                  "0 14px 28px rgba(91, 74, 66, 0.18), inset 0 2px 3px rgba(255,255,255,0.94)",
              }}
            >
              <div
                className="relative h-[86%] w-[86%] overflow-hidden rounded-full"
                style={{
                  boxShadow: "inset 0 5px 14px rgba(52, 46, 38, 0.2)",
                }}
              >
                {/* Natural Banana Leaf Liner */}
                <div
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 32% 26%, #34774D 0%, #245A38 58%, #1A4329 100%)",
                    boxShadow: "inset 0 0 16px rgba(10, 26, 15, 0.45)",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full opacity-30"
                  style={{
                    background:
                      "repeating-linear-gradient(124deg, transparent 0px, transparent 7px, rgba(176, 224, 186, 0.38) 8px, transparent 10px)",
                  }}
                />

                {/* 1. Rice / Noodle Base Cutout (Parabolic Drop-in) */}
                <motion.div
                  key={base?.code}
                  initial={{ y: -32, scale: 0.8, opacity: 0 }}
                  animate={{ y: 0, scale: isJumbo ? 1.12 : 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 18 }}
                  className="pointer-events-none absolute bottom-2 left-1/2 z-10 h-[56%] w-[56%] -translate-x-1/2"
                >
                  <img
                    src={baseCutout}
                    alt={base?.name || "Nasi"}
                    width={150}
                    height={150}
                    className={`h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(8,22,12,0.5)] ${
                      base?.code === "base_nasi_merem"
                        ? "sepia-[0.28] saturate-[1.35]"
                        : base?.code === "base_mie_tek"
                          ? "sepia-[0.42] saturate-[1.6]"
                          : ""
                    }`}
                  />
                </motion.div>

                {/* 2. Main Protein Cutout (Parabolic Toss-in) */}
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={protein?.code}
                    initial={{ x: 46, y: -44, rotate: 14, scale: 0.72, opacity: 0 }}
                    animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                    exit={{ scale: 0.76, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 17 }}
                    className="pointer-events-none absolute left-2 top-3 z-20 h-[52%] w-[52%]"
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

                {/* 3. Vegetable Side Cutout (Tap to Remove) */}
                <AnimatePresence>
                  {hasVeg && veg ? (
                    <motion.button
                      key={veg.code}
                      type="button"
                      title={`Ketuk untuk melepas ${veg.name}`}
                      onClick={() => onClearSlot?.("veg")}
                      initial={{ x: 36, y: -36, rotate: -12, scale: 0.72, opacity: 0 }}
                      animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                      exit={{ scale: 0.65, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 310, damping: 18 }}
                      className="absolute right-2 top-4 z-20 h-[42%] w-[42%] transition-transform hover:scale-105 active:scale-95"
                    >
                      <img
                        src={vegCutout}
                        alt={veg.name}
                        width={110}
                        height={110}
                        className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(8,22,12,0.48)]"
                      />
                      <span className="sr-only">Hapus {veg.name}</span>
                    </motion.button>
                  ) : null}
                </AnimatePresence>

                {/* 4. Egg / Perkedel Cutout (Tap to Remove) */}
                <AnimatePresence>
                  {hasEgg && egg ? (
                    <motion.button
                      key={egg.code}
                      type="button"
                      title={`Ketuk untuk melepas ${egg.name}`}
                      onClick={() => onClearSlot?.("egg")}
                      initial={{ x: 28, y: -30, scale: 0.72, opacity: 0 }}
                      animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                      exit={{ scale: 0.65, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 310, damping: 18 }}
                      className="absolute bottom-4 right-2.5 z-30 h-[38%] w-[38%] transition-transform hover:scale-105 active:scale-95"
                    >
                      <img
                        src={eggCutout}
                        alt={egg.name}
                        width={100}
                        height={100}
                        className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(8,22,12,0.5)]"
                      />
                      <span className="sr-only">Hapus {egg.name}</span>
                    </motion.button>
                  ) : null}
                </AnimatePresence>

                {/* 5. Sambal Dollop */}
                <motion.div
                  key={sauce?.code}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 340, damping: 16 }}
                  className="pointer-events-none absolute bottom-5 left-3 z-30 h-[27%] w-[27%]"
                >
                  <img
                    src={sambalCutout}
                    alt={sauce?.name || "Sambal"}
                    width={64}
                    height={64}
                    className={`h-full w-full object-contain drop-shadow-[0_6px_10px_rgba(8,22,12,0.5)] ${
                      isGreenSambal ? "hue-rotate-[88deg] saturate-[1.1]" : ""
                    }`}
                  />
                </motion.div>

                {/* Subtle Warm Rising Aroma Steam Overlay */}
                <svg
                  viewBox="0 0 160 160"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 h-full w-full opacity-25"
                >
                  <path
                    d="M58 104 C50 86, 68 72, 60 52"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M96 98 C88 80, 106 66, 98 46"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Right Bento Side Pockets (Spice Level + Crunchy Kerupuk/Bawang) */}
          <div className="flex h-full flex-col justify-between gap-2.5">
            {/* Spice / Sambal Cup with Live Heat Aura on Lv 2-3 */}
            <div
              className={`flex flex-1 flex-col items-center justify-center rounded-[20px] border p-2.5 text-center shadow-[inset_0_2px_6px_rgba(91,74,66,0.06)] transition-colors ${
                spiceLevel >= 2
                  ? "border-[#E3B4A4] bg-[#FAE8E2]"
                  : "border-[#EADCD3] bg-[#F2E5DC]/80"
              }`}
            >
              <div className="relative h-12 w-12">
                <img
                  src={sambalCutout}
                  alt={sauce?.name || "Sambal"}
                  width={52}
                  height={52}
                  className={`h-full w-full object-contain drop-shadow-sm ${
                    isGreenSambal ? "hue-rotate-[88deg] saturate-[1.1]" : ""
                  }`}
                />
              </div>
              <span
                className={`font-mono-spec mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium text-white ${
                  spiceLevel >= 3
                    ? "bg-[#A61E14]"
                    : spiceLevel === 2
                      ? "bg-[#9A4E31]"
                      : "bg-[#232A26]"
                }`}
              >
                Lv {spiceLevel}
              </span>
              <span className="mt-0.5 line-clamp-1 text-[10px] font-semibold text-[#5B4A42]">
                {sauce?.name.replace("Sambal ", "") || "Sambal"}
              </span>
            </div>

            {/* Crunchy Side Compartment */}
            <div className="flex flex-1 flex-col items-center justify-center rounded-[20px] border border-[#EADCD3] bg-[#F2E5DC]/80 p-2.5 text-center shadow-[inset_0_2px_6px_rgba(91,74,66,0.06)]">
              {hasKerupuk || hasBawang ? (
                <>
                  <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="#FAF6EE"
                      stroke="#DCC8B6"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M11 22 C13 14, 21 12, 27 16 C31 19, 28 28, 20 28 C14 28, 10 25, 11 22 Z"
                      fill="#F3E5CE"
                      stroke="#C99B6B"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M15 20 Q20 17 24 21 Q20 25 15 20 Z"
                      fill="none"
                      stroke="#B88252"
                      strokeWidth="1.2"
                    />
                    {hasBawang ? (
                      <>
                        <circle cx="16" cy="14" r="1.6" fill="#9A4E31" />
                        <circle cx="25" cy="13" r="1.5" fill="#7D3B21" />
                        <circle cx="21" cy="25" r="1.6" fill="#9A4E31" />
                      </>
                    ) : null}
                  </svg>
                  <span className="mt-1 line-clamp-1 text-[10px] font-semibold text-[#232A26]">
                    {hasKerupuk && hasBawang
                      ? "Kerupuk+"
                      : hasKerupuk
                        ? "Kerupuk"
                        : "Bawang"}
                  </span>
                </>
              ) : (
                <span className="text-[10px] font-medium text-[#5B4A42]">
                  + Pelengkap
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
