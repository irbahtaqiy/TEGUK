"use client";

import React from "react";
import { motion } from "framer-motion";
import type { BuilderComponentDTO, CoffeeRecipeConfig } from "@/lib/types";

interface CoffeeGlassCanvasProps {
  config: CoffeeRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [120, 72, 42];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixHex(a: string, b: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(r1 * (1 - w) + r2 * w);
  const g = Math.round(g1 * (1 - w) + g2 * w);
  const bl = Math.round(b1 * (1 - w) + b2 * w);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function computeCoffeeTaste(
  config: CoffeeRecipeConfig,
  componentsByCode: Map<string, BuilderComponentDTO>
) {
  const keys = [
    config.vessel,
    config.bean,
    config.shot,
    config.milk,
    config.syrup,
    config.sweetness,
    config.ice,
    config.finishing,
  ];
  const sums = { body: 18, acidity: 18, sweetness: 22, bitterness: 22, caffeine: 25 };
  let totalKcal = 0;

  for (const code of keys) {
    const comp = componentsByCode.get(code);
    if (!comp) continue;
    totalKcal += comp.kcal;
    sums.body += comp.taste.body || 0;
    sums.acidity += comp.taste.acidity || 0;
    sums.sweetness += comp.taste.sweetness || 0;
    sums.bitterness += comp.taste.bitterness || 0;
    sums.caffeine += comp.taste.caffeine || 0;
  }

  if (config.milk !== "milk_none" && config.milk !== "milk_tonic") {
    if (config.milkRatio === "CREAMY") {
      sums.body += 12;
      sums.sweetness += 8;
      sums.bitterness -= 10;
      totalKcal += 35;
    } else if (config.milkRatio === "LIGHT") {
      sums.body -= 6;
      sums.bitterness += 8;
      totalKcal = Math.max(0, totalKcal - 25);
    }
  }

  const clamp = (v: number) => Math.max(8, Math.min(96, Math.round(v)));
  const metrics = {
    body: clamp(sums.body),
    acidity: clamp(sums.acidity),
    sweetness: clamp(sums.sweetness),
    bitterness: clamp(sums.bitterness),
    caffeine: clamp(sums.caffeine),
  };

  const descriptors: string[] = [];
  if (metrics.body >= 68) descriptors.push("Tekstur kental lembut");
  else if (metrics.body <= 38) descriptors.push("Ringan dan bersih");
  if (metrics.acidity >= 55) descriptors.push("Sentuhan cerah segar");
  if (metrics.sweetness >= 65) descriptors.push("Manis kaya karamel");
  else if (metrics.sweetness <= 30) descriptors.push("Kering tanpa manis berlebih");
  if (metrics.bitterness >= 65) descriptors.push("Karakter kopi tegas");
  if (metrics.caffeine <= 25) descriptors.push("Rendah kafein");
  if (descriptors.length === 0) descriptors.push("Seimbang untuk tegukan harian");

  return { metrics, totalKcal, sensorySummary: descriptors.slice(0, 3).join(", ") };
}

export function CoffeeGlassCanvas({
  config,
  componentsByCode,
}: CoffeeGlassCanvasProps) {
  const vessel = componentsByCode.get(config.vessel);
  const bean = componentsByCode.get(config.bean);
  const shot = componentsByCode.get(config.shot);
  const milk = componentsByCode.get(config.milk);
  const syrup = componentsByCode.get(config.syrup);
  const sweetness = componentsByCode.get(config.sweetness);
  const ice = componentsByCode.get(config.ice);
  const finishing = componentsByCode.get(config.finishing);

  const isHot = (vessel?.visualMeta.temp as string) === "HOT";
  const isLarge = (vessel?.visualMeta.size as string) === "LRG";
  const shots = (shot?.visualMeta.shots as number) || 2;
  const isBlack = Boolean(milk?.visualMeta.isBlack);
  const isSparkling = Boolean(milk?.visualMeta.isSparkling);
  const hasSyrup = Boolean(syrup?.visualMeta.hasLayer);
  const sweetLevel = (sweetness?.visualMeta.level as number) ?? 0.5;
  const cubes = isHot ? 0 : ((ice?.visualMeta.cubes as number) ?? 4);
  const finishKind = (finishing?.visualMeta.kind as string) || "none";

  const beanHex = bean?.visualHex || "#3C2014";
  const milkHex = milk?.visualHex || "#F5ECE0";
  const syrupHex = syrup?.visualHex || "#7C350D";

  const milkWeight = isBlack
    ? 0
    : isSparkling
      ? 0.25
      : (config.milkRatio === "CREAMY" ? 0.72 : config.milkRatio === "LIGHT" ? 0.42 : 0.58) -
        (shots - 1) * 0.08;

  const blendedLiquid = isBlack
    ? beanHex
    : isSparkling
      ? "#DCECEB"
      : mixHex(beanHex, milkHex, milkWeight);

  const espressoBandColor = beanHex;
  const syrupHeight = hasSyrup ? Math.max(12, Math.round(14 + sweetLevel * 22)) : 0;
  const espressoHeight = 20 + shots * 11;
  const foamHeight =
    finishKind === "coldfoam" ? 24 : finishKind === "microfoam" ? 18 : 0;

  const vesselHeight = isHot ? (isLarge ? 132 : 118) : isLarge ? 186 : 168;
  const baseBottomY = 238;
  const topRimY = baseBottomY - vesselHeight;
  const liquidTopY = topRimY + (isHot ? 18 : 24);
  const totalLiquidHeight = baseBottomY - 8 - liquidTopY;
  const syrupY = baseBottomY - 8 - syrupHeight;
  const espressoY = isSparkling
    ? liquidTopY + 6
    : Math.max(liquidTopY + 14, syrupY - espressoHeight);

  const clipId = isHot ? "hot-cup-clip" : "iced-glass-clip";
  const glassPath = isHot
    ? `M 64 ${topRimY} H 176 L 168 ${baseBottomY - 24} C 165 ${baseBottomY - 4} 148 ${baseBottomY} 120 ${baseBottomY} C 92 ${baseBottomY} 75 ${baseBottomY - 4} 72 ${baseBottomY - 24} Z`
    : `M 62 ${topRimY} H 178 L 164 ${baseBottomY - 8} C 163 ${baseBottomY - 1} 156 ${baseBottomY} 148 ${baseBottomY} H 92 C 84 ${baseBottomY} 77 ${baseBottomY - 1} 76 ${baseBottomY - 8} Z`;

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 240 264"
        className="h-56 w-52 sm:h-64 sm:w-60"
        role="img"
        aria-label={`Pratinjau gelas racikan kopi ${vessel?.name || ""}`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={glassPath} />
          </clipPath>
          <linearGradient id="glass-sheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        <ellipse cx="120" cy="247" rx="56" ry="8" fill="#1E1611" opacity="0.11" />

        {isHot ? (
          <>
            <path
              d={`M 96 ${topRimY - 12} C 92 ${topRimY - 24} 102 ${topRimY - 30} 98 ${topRimY - 40}`}
              stroke="#7A6A5E"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
            <path
              d={`M 122 ${topRimY - 14} C 118 ${topRimY - 26} 128 ${topRimY - 34} 124 ${topRimY - 44}`}
              stroke="#7A6A5E"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
            <path
              d={`M 146 ${topRimY - 11} C 142 ${topRimY - 22} 152 ${topRimY - 29} 148 ${topRimY - 38}`}
              stroke="#7A6A5E"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.45"
            />
            <path
              d={`M 173 ${topRimY + 20} H 188 C 202 ${topRimY + 20} 210 ${topRimY + 32} 210 ${topRimY + 46} C 210 ${topRimY + 62} 200 ${topRimY + 74} 186 ${topRimY + 74} H 168`}
              fill="none"
              stroke="#D8C9B8"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d={`M 173 ${topRimY + 20} H 188 C 202 ${topRimY + 20} 210 ${topRimY + 32} 210 ${topRimY + 46} C 210 ${topRimY + 62} 200 ${topRimY + 74} 186 ${topRimY + 74} H 168`}
              fill="none"
              stroke="#1E1611"
              strokeOpacity="0.18"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        ) : null}

        <path
          d={glassPath}
          fill={isHot ? "#EFE6DA" : "#FFFFFF"}
          fillOpacity={isHot ? 0.92 : 0.65}
          stroke="#1E1611"
          strokeOpacity="0.24"
          strokeWidth="2"
        />

        <g clipPath={`url(#${clipId})`}>
          {/* Base milk / blended liquid */}
          <motion.rect
            x="55"
            width="130"
            initial={false}
            animate={{
              y: liquidTopY,
              height: totalLiquidHeight + 12,
              fill: blendedLiquid,
            }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />

          {/* Espresso extraction layer */}
          <motion.rect
            x="55"
            width="130"
            initial={false}
            animate={{
              y: espressoY,
              height: espressoHeight,
              fill: espressoBandColor,
              opacity: isBlack ? 0.98 : isSparkling ? 0.9 : 0.68,
            }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />

          {/* Dense bottom syrup / gula aren layer */}
          {hasSyrup ? (
            <motion.rect
              x="55"
              width="130"
              initial={false}
              animate={{
                y: syrupY,
                height: syrupHeight + 12,
                fill: syrupHex,
              }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            />
          ) : null}

          {/* Sparkling tonic bubbles */}
          {isSparkling ? (
            <g fill="#FFFFFF" opacity="0.65">
              <circle cx="92" cy={baseBottomY - 34} r="2.2" />
              <circle cx="114" cy={baseBottomY - 58} r="1.8" />
              <circle cx="138" cy={baseBottomY - 46} r="2.5" />
              <circle cx="148" cy={baseBottomY - 82} r="1.9" />
              <circle cx="98" cy={baseBottomY - 94} r="2.1" />
            </g>
          ) : null}

          {/* Floating ice cubes */}
          {cubes > 0 ? (
            <g>
              {Array.from({ length: cubes }).map((_, idx) => {
                const positions = [
                  { x: 80, y: liquidTopY + 8, rot: -10 },
                  { x: 118, y: liquidTopY + 12, rot: 12 },
                  { x: 142, y: liquidTopY + 6, rot: -6 },
                  { x: 96, y: liquidTopY + 34, rot: 15 },
                  { x: 132, y: liquidTopY + 36, rot: -12 },
                ];
                const pos = positions[idx % positions.length];
                return (
                  <motion.rect
                    key={idx}
                    x={pos.x}
                    y={pos.y}
                    width="24"
                    height="22"
                    rx="5"
                    transform={`rotate(${pos.rot} ${pos.x + 12} ${pos.y + 11})`}
                    fill="#FFFFFF"
                    fillOpacity="0.48"
                    stroke="#FFFFFF"
                    strokeOpacity="0.78"
                    strokeWidth="1.2"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                  />
                );
              })}
            </g>
          ) : null}

          {/* Top foam cap */}
          {foamHeight > 0 ? (
            <motion.rect
              x="55"
              width="130"
              initial={false}
              animate={{
                y: liquidTopY - 4,
                height: foamHeight,
                fill: finishing?.visualHex || "#FFFDF8",
              }}
              transition={{ duration: 0.3 }}
            />
          ) : null}

          {/* Cinnamon or cocoa dusting */}
          {finishKind === "dust" ? (
            <g fill={finishing?.visualHex || "#8C4A1E"} opacity="0.85">
              <circle cx="92" cy={liquidTopY + 3} r="2.2" />
              <circle cx="104" cy={liquidTopY + 5} r="1.8" />
              <circle cx="116" cy={liquidTopY + 2} r="2.4" />
              <circle cx="128" cy={liquidTopY + 5} r="2" />
              <circle cx="141" cy={liquidTopY + 3} r="2.2" />
              <circle cx="150" cy={liquidTopY + 5} r="1.7" />
            </g>
          ) : null}

          {!isHot ? <path d={glassPath} fill="url(#glass-sheen)" /> : null}
        </g>

        <path
          d={glassPath}
          fill="none"
          stroke="#1E1611"
          strokeOpacity="0.3"
          strokeWidth="2"
        />

        {/* Rim ellipse */}
        <ellipse
          cx="120"
          cy={topRimY}
          rx={isHot ? 56 : 58}
          ry="6"
          fill={isHot ? "#FAF4EC" : "#FFFFFF"}
          fillOpacity="0.7"
          stroke="#1E1611"
          strokeOpacity="0.22"
          strokeWidth="1.4"
        />
      </svg>

      {/* Layer Legend */}
      <div className="mt-1 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium text-[#5C4D42]">
        <span className="rounded-full border border-[#E2D7C8] bg-[#FAF6F0] px-2.5 py-0.5">
          {(vessel?.visualMeta.ml as number) || 250} ml
        </span>
        <span className="rounded-full border border-[#E2D7C8] bg-[#FAF6F0] px-2.5 py-0.5">
          {isHot ? "Panas" : "Dingin"}
        </span>
        <span className="rounded-full border border-[#E2D7C8] bg-[#FAF6F0] px-2.5 py-0.5">
          {shots} Shot
        </span>
      </div>
    </div>
  );
}

export function TasteProfileRadar({
  metrics,
  sensorySummary,
  kcal,
}: {
  metrics: {
    body: number;
    acidity: number;
    sweetness: number;
    bitterness: number;
    caffeine: number;
  };
  sensorySummary: string;
  kcal: number;
}) {
  const axes = [
    { key: "body", label: "Body", val: metrics.body },
    { key: "acidity", label: "Asam", val: metrics.acidity },
    { key: "sweetness", label: "Manis", val: metrics.sweetness },
    { key: "bitterness", label: "Pahit", val: metrics.bitterness },
    { key: "caffeine", label: "Kafein", val: metrics.caffeine },
  ];

  const cx = 100;
  const cy = 96;
  const maxR = 62;

  const pointAt = (index: number, pct: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axes.length;
    const r = (pct / 100) * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  };

  const dataPolygon = axes
    .map((axis, idx) => pointAt(idx, axis.val).join(","))
    .join(" ");

  return (
    <div className="rounded-[14px] border border-[#E2D7C8] bg-[#FAF6F0] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#1E1611]">Profil Rasa Kopi</p>
        <span className="tabular-nums text-xs font-medium text-[#5C4D42]">
          ~{kcal} kkal
        </span>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <svg
          viewBox="0 0 200 192"
          className="h-32 w-32 shrink-0"
          role="img"
          aria-label={`Radar rasa: Body ${metrics.body}, Asam ${metrics.acidity}, Manis ${metrics.sweetness}, Pahit ${metrics.bitterness}, Kafein ${metrics.caffeine}`}
        >
          {[33, 66, 100].map((ring) => (
            <polygon
              key={ring}
              points={axes.map((_, idx) => pointAt(idx, ring).join(",")).join(" ")}
              fill="none"
              stroke="#D8CBB8"
              strokeWidth="1"
            />
          ))}
          {axes.map((_, idx) => {
            const [x, y] = pointAt(idx, 100);
            return (
              <line
                key={idx}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="#DFD3C2"
                strokeWidth="1"
              />
            );
          })}
          <polygon
            points={dataPolygon}
            fill="#A84A14"
            fillOpacity="0.24"
            stroke="#A84A14"
            strokeWidth="2"
          />
          {axes.map((axis, idx) => {
            const [lx, ly] = pointAt(idx, 124);
            return (
              <text
                key={axis.key}
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#5C4D42"
                fontSize="11"
                fontWeight="600"
              >
                {axis.label}
              </text>
            );
          })}
        </svg>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs leading-relaxed text-[#5C4D42]">{sensorySummary}.</p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#5C4D42] tabular-nums">
            <span>Body {metrics.body}%</span>
            <span>Manis {metrics.sweetness}%</span>
            <span>Pahit {metrics.bitterness}%</span>
            <span>Kafein {metrics.caffeine}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
